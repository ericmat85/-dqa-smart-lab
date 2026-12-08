"""Run the Node packet through BusinessAI and a synthetic provider."""
import json
import sqlite3
import sys
from concurrent.futures import wait
from contextlib import closing, contextmanager
from unittest.mock import create_autospec, patch

from test_business_ai import Ledger, Tests
from gateway.e4_preview_ledger import nanos


def windows_packet_ledger(path, identity):
    """The Node packet contract uses an isolated test ledger on Windows."""
    @contextmanager
    def connect():
        with closing(sqlite3.connect(path.as_uri() + "?mode=rw", uri=True)) as db:
            with db:
                yield db

    with connect() as db:
        stored_identity, cap, expires, maximum = db.execute(
            "SELECT identity, cap, expires, max_concurrent FROM budget WHERE id=1"
        ).fetchone()
    assert stored_identity == identity
    ledger = create_autospec(Ledger, instance=True, spec_set=True)
    ledger.connect.side_effect = connect
    ledger.snapshot.return_value = {
        "cap_nanos": cap, "expires": expires, "max_concurrent": maximum
    }
    ledger.bind_session.return_value = 0

    def reserve(operation, subject, amount, *args, reservation_guard):
        with connect() as db:
            reservation_guard(db, nanos(amount))

    def dispatch(operation, binding, generation, now, cancelled, dispatch_guard):
        assert not cancelled
        with connect() as db:
            dispatch_guard(db)

    ledger.reserve.side_effect = reserve
    ledger.authorize_dispatch.side_effect = dispatch
    return ledger


def main():
    packet = json.load(sys.stdin)
    fixture = Tests()
    if sys.platform == "win32":
        fixture.setUp(ledger_factory=windows_packet_ledger)
    else:
        fixture.setUp()
    try:
        executor = fixture.app.states[packet["engine"]].service.executor
        submit = executor.submit

        def submit_packet(dispatch):
            # Exercise the real ledger and mock HTTP worker before inspecting its packet.
            # The separate deadline test uses the unmodified asynchronous executor.
            future = submit(dispatch)
            wait([future])
            return future

        with patch.object(executor, "submit", submit_packet):
            result = fixture.generate(packet)
        assert result["execution_mode"] == "MOCK"
        assert result["operation_id"] == packet["operation_id"]
        assert len(fixture.calls) == 1
        model_input = json.loads(json.loads(fixture.calls[0].content)["input"])
        assert model_input["context"] == packet["context"]
        if sys.platform == "win32":
            ledger = fixture.app.states[packet["engine"]].ledger
            ledger.reserve.assert_called_once()
            ledger.authorize_dispatch.assert_called_once()
            ledger.settle.assert_called_once()
            operation = ledger.reserve.call_args.args[0]
            assert ledger.authorize_dispatch.call_args.args[0] == operation
            assert ledger.settle.call_args.args[0] == operation
            ledger.transport_done.assert_called_once_with(operation)
        print("ACTUAL_BACKEND_INPUT_BOUND_ACCEPTED")
    finally:
        fixture.tearDown()


if __name__ == "__main__":
    main()

"""Rebuild the OFL-licensed PDF subset source using Python and fontTools."""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont


def main():
    fonts = Path(__file__).resolve().parents[1] / "public" / "fonts"
    font = TTFont(fonts / "NotoSansCJKtc-Regular.otf", recalcTimestamp=False)
    outlines = font.getGlyphSet()
    glyphs = {}
    for name in font.getGlyphOrder():
        pen = TTGlyphPen(None)
        outlines[name].draw(Cu2QuPen(pen, max_err=1, reverse_direction=True))
        glyphs[name] = pen.glyph()

    builder = FontBuilder(font=font)
    builder.isTTF = True
    font.sfntVersion = "\x00\x01\x00\x00"
    del font["CFF "]
    font["post"].formatType = 3.0
    builder.setupGlyf(glyphs)
    # The PDF subset writer uses short glyph offsets for small character sets.
    font["glyf"].padding = 4
    builder.setupMaxp()
    for tag in ("BASE", "VORG", "DSIG", "GPOS", "GSUB", "vhea", "vmtx"):
        if tag in font:
            del font[tag]

    family = "DQA Archive Sans"
    names = {1: family, 3: family + " Regular", 4: family + " Regular",
             6: "DQAArchiveSans-Regular", 16: family}
    for record in font["name"].names:
        if record.nameID in names:
            record.string = names[record.nameID].encode(record.getEncoding())
    font.save(fonts / "DQAArchiveSans-Regular.ttf")


if __name__ == "__main__":
    main()

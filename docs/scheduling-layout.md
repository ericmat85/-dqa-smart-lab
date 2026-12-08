# Compact scheduling layout

The native batch-selection table has ten columns. Its old nine-column width rules gave the selection checkbox 14% of the table and left virtually no width for Actions. On the public English schedule page at 1920px, Actions wrapped vertically and expanded the header to 177.5px.

The shared table now declares its columns explicitly. Selection reserves 40px and Actions reserves 64px; the timeline takes the remaining space after the data columns. Both the selectable ten-column table and read-only nine-column table use this layout, including the operator and equipment groups. Narrow screens retain contained horizontal scrolling.

Table padding, the selection summary and surrounding vertical spacing are reduced. IDs and real sample values remain intact; an unassigned sample displays a dash with its explanation in a tooltip and accessible label. No scheduling, permission, approval or persistence behavior changes.

Validation:

- English native-table regression covers 1920, 1440 and 1280px widths, grouped views, selection state, accessible sample explanation, edit access and a 375px scroll container. The desktop header measures 40px and typical long-ID rows about 55px at 1920px.
- Existing native batch tests cover saving only selected cases through the authenticated synthetic gateway, read-only restrictions, selection across pages and the 20-case limit.
- Browser-mode registration, production build, lint and whitespace checks are run before release. These focused checks do not imply the historical full CI suite is green.

The browser fixtures use synthetic records and never call live AI providers or write production cases.

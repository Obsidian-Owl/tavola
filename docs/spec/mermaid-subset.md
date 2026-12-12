# Mermaid subset 1.0

**Status:** current. **Purpose:** the Tavola subset of Mermaid for the `mermaid` block: accepted and rejected constructs, grammar and outline. **Owner:** [components](../architecture/components.md).

`@tavola/core` holds the only subset parser. It checks the diagram text and builds the outline before Mermaid receives any text. The block limits are in [pins](../architecture/pins.md#10-resource-limits). The diagnostics are in [components](../architecture/components.md#11-validator-checks). The Mermaid configuration is in [locked configuration](engine-config.md#1-mermaid).

## 1. Accepted constructs

| Part | Accepted |
|---|---|
| Header | A `---` front matter with only `id`. Plain mode also accepts a diagram with no header. |
| Diagram types | `flowchart` (`graph` is an alias; the writer emits `flowchart`) with `TB`, `TD`, `BT`, `LR` or `RL`; `sequenceDiagram` |
| Both types | `accTitle:` (required); `accDescr:` or `accDescr { … }` (required); `%%` comments |
| Flowchart nodes | Shapes `[ ]`, `( )`, `([ ])`, `[[ ]]`, `[( )]`, `(( ))`, `> ]`, `{ }`, `{{ }}`, `[/ /]`, `[\ \]`. The form `@{ shape: NAME, label: "…" }` with `rect`, `rounded`, `stadium`, `subproc`, `cyl`, `circle`, `diam`, `hex`, `doc`, `docs`, `das` or `lin-cyl` |
| Flowchart edges | `-->`, `---`, `-.->`, `-.-`, `==>`, `===`, `--o`, `--x`, `<-->`, each with an optional `\|label\|`; `A & B --> C` |
| Flowchart groups | `subgraph id ["Title"]` … `end`, nested up to the depth in [pins](../architecture/pins.md#10-resource-limits); `direction` inside a group |
| Sequence participants | `participant` and `actor`, with an optional `as` alias; `create` and `destroy`; `box Label` … `end` with no colour |
| Sequence messages | Arrows `->`, `-->`, `->>`, `-->>`, `-x`, `--x`, `-)`, `--)` and `<<->>`, with an optional `+` or `-` |
| Sequence control | `activate`, `deactivate`; `Note left of`, `Note right of`, `Note over`; `autonumber`; `loop`, `alt`, `else`, `opt`, `par`, `and`, `critical`, `option`, `break` and `end` |
| Label text | Plain text, `<br>` and `<br/>`, and Mermaid entity codes such as `#quot;` |

## 2. Rejected constructs

The core rejects each of these before Mermaid sees the text. Each gives the diagnostic `schema.diagram-subset`, and the block shows its placeholder.

| Construct | Reason |
|---|---|
| A first statement other than `flowchart`, `graph` or `sequenceDiagram`, such as `architecture-beta`, `C4Context`, `block`, `pie` or `xychart` | A small parser surface |
| A front matter key other than `id`, such as `config` or `title`; a `%%{…}%%` directive | Configuration from the file |
| `classDef`, `class`, `:::`, `style`, `linkStyle`, `rect`; a `box` with a colour | Author colours and CSS injection |
| `click`, `href`, `call`, `link`, `links`, `properties`, `details` | Links and callbacks |
| `img:`, `icon:`, participant `@{…}` types, `animate`, edge ids | Images, icons and other features outside the subset |
| An HTML tag other than `<br>`; KaTeX `$$`; Markdown strings in backticks | HTML and other markup in labels |

The subset allows `%%` comments. [Security](../architecture/security.md) reports them as hidden text.

`tavola check --fix` adds an absent `id` header (`machineApplicable`). It offers to remove `classDef` and `style` lines (`maybeIncorrect`).

## 3. Grammar

The grammar uses ISO 14977 EBNF. Each statement is one line. The parser ignores spaces and tabs at the start and end of a line, and empty lines. The lexical rules at the end define `NL`, `SP`, `char`, `digit`, `letter` and `lower`.

```ebnf
diagram       = [ header ] , ( flowchart | sequence ) ;
header        = "---" , NL , "id:" , SP , block-id , NL , "---" , NL ;
block-id      = lower , { lower | digit } , { "-" , ( lower | digit ) , { lower | digit } } ;

(* Statements in both diagram types *)
acc-stmt      = "accTitle:" , text , NL
              | "accDescr:" , text , NL
              | "accDescr" , [ SP ] , "{" , NL , { text , NL } , "}" , NL ;
comment       = "%%" , [ char - "{" , { char } ] , NL ;
text          = { char - ( "<" | "$" | "`" ) | "<br>" | "<br/>" | entity } ;
entity        = "#" , ( digit , { digit } | letter , { letter } ) , ";" ;
quoted        = '"' , { text-char - '"' } , '"' ;

(* Flowchart *)
flowchart     = ( "flowchart" | "graph" ) , SP , direction , NL , { fc-stmt } ;
direction     = "TB" | "TD" | "BT" | "LR" | "RL" ;
fc-stmt       = acc-stmt | comment | node-stmt | edge-stmt | subgraph
              | "direction" , SP , direction , NL ;
subgraph      = "subgraph" , SP , node-id , [ [ SP ] , "[" , label , "]" ] , NL ,
                { fc-stmt } , "end" , NL ;                   (* depth: see pins *)
node-stmt     = node , NL ;
node          = node-id , [ shape | shape-object ] ;
shape         = "[" , label , "]"   | "(" , label , ")"   | "([" , label , "])"
              | "[[" , label , "]]" | "[(" , label , ")]" | "((" , label , "))"
              | ">" , label , "]"   | "{" , label , "}"   | "{{" , label , "}}"
              | "[/" , label , "/]" | "[\" , label , "\]" ;
shape-object  = "@{" , [ SP ] , "shape:" , [ SP ] , shape-name , [ SP ] , "," , [ SP ] ,
                "label:" , [ SP ] , quoted , [ SP ] , "}" ;
shape-name    = "rect" | "rounded" | "stadium" | "subproc" | "cyl" | "circle"
              | "diam" | "hex" | "doc" | "docs" | "das" | "lin-cyl" ;
label         = quoted | plain-label ;
plain-label   = { text-char - ( "[" | "]" | "(" | ")" | "{" | "}" | "|" | '"' ) } ;
edge-stmt     = node-group , edge-link , node-group , { edge-link , node-group } , NL ;
edge-link     = [ SP ] , edge , [ "|" , label , "|" ] , [ SP ] ;
edge          = "-->" | "---" | "-.->" | "-.-" | "==>" | "===" | "--o" | "--x" | "<-->" ;
node-group    = node , { [ SP ] , "&" , [ SP ] , node } ;

(* Sequence diagram *)
sequence      = "sequenceDiagram" , NL , { sq-stmt } ;
sq-stmt       = acc-stmt | comment | participant | create | destroy | box
              | message | note | activation | "autonumber" , NL | block ;
participant   = ( "participant" | "actor" ) , SP , actor-id , [ SP , "as" , SP , text ] , NL ;
create        = "create" , SP , participant ;
destroy       = "destroy" , SP , actor-id , NL ;
box           = "box" , [ SP , text ] , NL , { participant } , "end" , NL ;   (* no colour *)
message       = actor-id , arrow , [ "+" | "-" ] , actor-id , ":" , text , NL ;
arrow         = "->>" | "-->>" | "->" | "-->" | "-x" | "--x" | "-)" | "--)" | "<<->>" ;
note          = "Note" , SP , ( ( "left of" | "right of" ) , SP , actor-id
              | "over" , SP , actor-id , [ "," , [ SP ] , actor-id ] ) , ":" , text , NL ;
activation    = ( "activate" | "deactivate" ) , SP , actor-id , NL ;
block         = block-open , NL , { sq-stmt | block-branch } , "end" , NL ;
block-open    = ( "loop" | "alt" | "opt" | "par" | "critical" | "break" ) , [ SP , text ] ;
block-branch  = ( "else" | "and" | "option" ) , [ SP , text ] , NL ;

(* Lexical *)
node-id       = id-char , { id-char | "-" } ;     (* not a keyword *)
actor-id      = id-char , { id-char } ;
id-char       = letter | digit | "_" ;
text-char     = char - ( "<" | "$" | "`" ) | "<br>" | "<br/>" | entity ;
NL            = ? EOL of tavola-grammar.md section 7: LF, CR LF or CR ? ;
SP            = ( " " | TAB ) , { " " | TAB } ;
TAB           = ? U+0009 ? ;
char          = ? any Unicode scalar value except LF and CR ? ;
digit         = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
letter        = lower | ? an ASCII capital letter, A to Z ? ;
lower         = ? an ASCII small letter, a to z ? ;
```

Rules that the grammar does not show:

- A `node-id` MUST NOT be a keyword of the subset or of Mermaid, such as `end`, `subgraph`, `click`, `style` or `class`.
- A `box` label MUST NOT start with a colour name or a colour function such as `rgb(`.
- The conformance suite holds the full test set, with each shape form, arrow and block keyword. CI parses each valid example with the pinned Mermaid version.

## 4. Outline

The subset parser builds the outline. The outline is the long text alternative of the diagram and part of its index text.

| Diagram | Outline |
|---|---|
| Flowchart | One line for each group with its node labels, then one line for each edge, such as "Web app → API gateway: HTTPS" |
| Sequence | One numbered line for each message, such as "1. Browser → API: Submit cart", and one "Note:" line for each note |

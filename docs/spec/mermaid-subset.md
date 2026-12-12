# Mermaid subset 1.0

**Status:** current. **Purpose:** the Tavola subset of Mermaid for the `mermaid` block: accepted and rejected constructs, grammar and outline. **Owner:** [components](../architecture/components.md).

`@tavola/core` holds the only subset parser. It checks the diagram text and builds the outline before Mermaid receives any text. The block limits are in [pins](../architecture/pins.md#10-resource-limits). The [rule registry](rules.md#registry) gives the diagnostics. The Mermaid configuration is in [locked configuration](engine-config.md#1-mermaid).

## 1. Accepted constructs

| Section | Accepted |
|---|---|
| Header | Exactly three lines: `---`, then `id: <id>`, then `---`. The id has no quotes, and the header holds no JSON, no other key and no comment. Plain mode also accepts a diagram with no header. |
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

`@tavola/core` rejects each of these before Mermaid sees the text. Each gives the diagnostic `schema.diagram-subset`, and the block shows its placeholder.

| Construct | Reason |
|---|---|
| A first statement other than `flowchart`, `graph` or `sequenceDiagram`, such as `architecture-beta`, `C4Context`, `block`, `pie` or `xychart` | Each other diagram type adds parser code to check and to test |
| A front matter key other than `id`, such as `config` or `title`; a `%%{…}%%` directive | Configuration from the file |
| `classDef`, `class`, `:::`, `style`, `linkStyle`, `rect`; a `box` with a colour | Author colours and CSS injection |
| `click`, `href`, `call`, `link`, `links`, `properties`, `details` | Links and callbacks |
| `img:`, `icon:`, participant `@{…}` types, `animate`, edge ids | Images, icons and other features outside the subset |
| An HTML tag other than `<br>` or `<br/>`; KaTeX `$$`; a backtick, which starts a Markdown string | HTML and other markup in labels |

The subset allows `%%` comments. [Security](../architecture/security.md) reports them as hidden text.

The `mermaid` header is narrower than the payload header of [tavola-grammar §4](tavola-grammar.md#4-rich-blocks) on purpose. That grammar accepts any Tavola YAML mapping or JSON object. The subset accepts only the exact form `id: <id>`. A header in any other form, such as `id: "approval-flow"` or `{"id": "approval-flow"}`, gives `schema.diagram-subset`.

`tavola check --fix` adds an absent `id` header (`machineApplicable`). It offers to remove `classDef` and `style` lines (`maybeIncorrect`).

## 3. Grammar

The grammar uses ISO 14977 EBNF. Each statement is one line. The parser ignores spaces and tabs at the start and end of a line, and empty lines. The lexical rules at the end define the characters, such as `NL`, `SP`, `char` and `textChar`. Rule names use camelCase, because ISO 14977 reads `-` as its exception operator.

```ebnf
diagram       = [ header ] , ( flowchart | sequence ) ;
header        = "---" , NL , "id:" , SP , blockId , NL , "---" , NL ;
blockId       = lower , { lower | digit } , { "-" , ( lower | digit ) , { lower | digit } } ;
                (* also the length and reserved words of tavola-grammar.md section 5;
                   a break gives id.invalid *)

(* Statements in both diagram types *)
accStmt       = "accTitle:" , text , NL
              | "accDescr:" , text , NL
              | "accDescr" , [ SP ] , "{" , NL , { text , NL } , "}" , NL ;
comment       = "%%" , [ char - "{" , { char } ] , NL ;
text          = { textChar } ;                (* no "$$" and no HTML tag: see the rules *)
entity        = "#" , ( digit , { digit } | letter , { letter } ) , ";" ;
quoted        = '"' , { textChar - '"' } , '"' ;

(* Flowchart *)
flowchart     = ( "flowchart" | "graph" ) , SP , direction , NL , { fcStmt } ;
direction     = "TB" | "TD" | "BT" | "LR" | "RL" ;
fcStmt        = accStmt | comment | nodeStmt | edgeStmt | subgraph
              | "direction" , SP , direction , NL ;
subgraph      = "subgraph" , SP , nodeId , [ [ SP ] , "[" , label , "]" ] , NL ,
                { fcStmt } , "end" , NL ;                   (* depth: see pins *)
nodeStmt      = node , NL ;
node          = nodeId , [ shape | shapeObject ] ;
shape         = "[" , label , "]"   | "(" , label , ")"   | "([" , label , "])"
              | "[[" , label , "]]" | "[(" , label , ")]" | "((" , label , "))"
              | ">" , label , "]"   | "{" , label , "}"   | "{{" , label , "}}"
              | "[/" , label , "/]" | "[\" , label , "\]" ;
shapeObject   = "@{" , [ SP ] , "shape:" , [ SP ] , shapeName , [ SP ] , "," , [ SP ] ,
                "label:" , [ SP ] , quoted , [ SP ] , "}" ;
shapeName     = "rect" | "rounded" | "stadium" | "subproc" | "cyl" | "circle"
              | "diam" | "hex" | "doc" | "docs" | "das" | "lin-cyl" ;
label         = quoted | plainLabel ;
plainLabel    = { textChar - ( "[" | "]" | "(" | ")" | "{" | "}" | "|" | '"' ) } ;
edgeStmt      = nodeGroup , edgeLink , nodeGroup , { edgeLink , nodeGroup } , NL ;
edgeLink      = [ SP ] , edge , [ "|" , label , "|" ] , [ SP ] ;
edge          = "-->" | "---" | "-.->" | "-.-" | "==>" | "===" | "--o" | "--x" | "<-->" ;
nodeGroup     = node , { [ SP ] , "&" , [ SP ] , node } ;

(* Sequence diagram *)
sequence      = "sequenceDiagram" , NL , { sqStmt } ;
sqStmt        = accStmt | comment | participant | create | destroy | box
              | message | note | activation | "autonumber" , NL | block ;
participant   = ( "participant" | "actor" ) , SP , actorId , [ SP , "as" , SP , text ] , NL ;
create        = "create" , SP , participant ;
destroy       = "destroy" , SP , actorId , NL ;
box           = "box" , [ SP , text ] , NL , { participant } , "end" , NL ;   (* no colour *)
message       = actorId , [ SP ] , arrow , [ SP ] , [ ( "+" | "-" ) , [ SP ] ] , actorId ,
                [ SP ] , ":" , text , NL ;
arrow         = "->>" | "-->>" | "->" | "-->" | "-x" | "--x" | "-)" | "--)" | "<<->>" ;
note          = "Note" , SP , ( ( "left of" | "right of" ) , SP , actorId
              | "over" , SP , actorId , [ "," , [ SP ] , actorId ] ) , [ SP ] , ":" , text , NL ;
activation    = ( "activate" | "deactivate" ) , SP , actorId , NL ;
block         = blockOpen , NL , { sqStmt | blockBranch } , "end" , NL ;
blockOpen     = ( "loop" | "alt" | "opt" | "par" | "critical" | "break" ) , [ SP , text ] ;
blockBranch   = ( "else" | "and" | "option" ) , [ SP , text ] , NL ;

(* Lexical *)
nodeId        = idChar , { idChar | "-" } ;     (* not a keyword *)
actorId       = idChar , { idChar } ;
idChar        = letter | digit | "_" ;
textChar      = char - "`" | lineBreak | entity ;
lineBreak     = "<br>" | "<br/>" ;
NL            = ? EOL of tavola-grammar.md section 7: LF, CR LF or CR ? ;
SP            = ( " " | TAB ) , { " " | TAB } ;
TAB           = ? U+0009 ? ;
char          = ? any Unicode scalar value except LF and CR ? ;
digit         = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
letter        = lower | ? an ASCII capital letter, A to Z ? ;
lower         = ? an ASCII lowercase letter, a to z ? ;
```

Rules that the grammar does not show:

- Diagram text MUST NOT hold `$$`. A single `$` is text.
- Diagram text MUST NOT hold an HTML tag other than `<br>` or `<br/>`. A `<` that a letter, `/`, `!` or `?` follows starts a tag. Any other `<` is text.
- A `nodeId` MUST NOT be a keyword of the subset or of Mermaid, such as `end`, `subgraph`, `click`, `style` or `class`.
- A `box` label MUST NOT start with a colour name or a colour function such as `rgb(`.
- The conformance suite holds the full test set, with each shape form, arrow and block keyword. CI parses each valid example with the pinned Mermaid version.

## 4. Outline

The subset parser builds the outline. The outline is the long text alternative of the diagram, and its index text includes the outline.

| Diagram | Outline |
|---|---|
| Flowchart | One line for each group with its node labels, then one line for each edge, such as "Web app → API gateway: HTTPS" |
| Sequence | One numbered line for each message, such as "1. Browser → API: Submit cart", and one "Note:" line for each note |

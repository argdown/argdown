# RFC 0001: Argdown Language Definition

| | |
|---|---|
| **RFC** | 0001 |
| **Title** | Argdown Language Definition |
| **Status** | Draft |
| **Authors** | Gregor Betz |
| **Created** | 2026-12-01 |
| **Related** |  |

## Contents

- [1 Summary](#1-summary)
- [2 Argdown Syntax](#2-argdown-syntax)
  - [2.1 Lexical layer](#21-lexical-layer)
  - [2.2 Syntactic layer](#22-syntactic-layer)
    - [2.2.1 Relation trees](#221-relation-trees)
    - [2.2.2 Relation lists](#222-relation-lists)
    - [2.2.3 Reconstructions](#223-reconstructions)
    - [2.2.4 Ambiguity resolution](#224-ambiguity-resolution)
    - [2.2.5 Syntactic constraints](#225-syntactic-constraints)
    - [2.2.6 Lists](#226-lists)
    - [2.2.7 Inline layer](#227-inline-layer)
- [3 Argdown Model](#3-argdown-model)
  - [3.1 Preliminaries](#31-preliminaries)
    - [3.1.1 Signatures](#311-signatures)
    - [3.1.2 Derivations](#312-derivations)
    - [3.1.3 Constraints](#313-constraints)
  - [3.2 Nodes](#32-nodes)
    - [3.2.1 Signatures](#321-signatures)
    - [3.2.2 Derivations](#322-derivations)
    - [3.2.3 Constraints](#323-constraints)
  - [3.3 Inferential layer](#33-inferential-layer)
    - [3.3.1 Signatures](#331-signatures)
    - [3.3.2 Derivations](#332-derivations)
    - [3.3.3 Constraints](#333-constraints)
  - [3.4 Logical layer](#34-logical-layer)
    - [3.4.1 Signatures](#341-signatures)
    - [3.4.2 Derivations](#342-derivations)
    - [3.4.3 Constraints](#343-constraints)
  - [3.5 Dialectical layer](#35-dialectical-layer)
    - [3.5.1 Signatures](#351-signatures)
    - [3.5.2 Derivations](#352-derivations)
    - [3.5.3 Constraints](#353-constraints)
  - [3.6 Anchoring](#36-anchoring)
    - [3.6.1 Anchored relations](#361-anchored-relations)
    - [3.6.2 Promised relations](#362-promised-relations)
    - [3.6.3 Reconciliation](#363-reconciliation)
  - [3.7 Subdebates](#37-subdebates)
    - [3.7.1 Signatures](#371-signatures)
    - [3.7.2 Derivations](#372-derivations)
    - [3.7.3 Constraints](#373-constraints)
- [4 From Syntax to Model](#4-from-syntax-to-model)
  - [4.1 Debate](#41-debate)
  - [4.2 Nodes](#42-nodes)
  - [4.3 Dialectical and logical relations](#43-dialectical-and-logical-relations)
  - [4.4 Arguments and inferences](#44-arguments-and-inferences)
  - [4.5 Sections](#45-sections)
- [5 Diagnostics](#5-diagnostics)
  - [5.1 Nodes](#51-nodes)
  - [5.2 Inferential layer](#52-inferential-layer)
  - [5.3 Logical layer](#53-logical-layer)
  - [5.4 Dialectical layer](#54-dialectical-layer)
  - [5.5 Anchoring](#55-anchoring)
- [Appendix A: Compatibility with Argdown 2.x](#appendix-a-compatibility-with-argdown-2x)
  - [A.1 What 2.x rejects and RFC 0001 accepts](#a1-what-2x-rejects-and-rfc-0001-accepts)
  - [A.2 What 2.x accepts and RFC 0001 rejects](#a2-what-2x-accepts-and-rfc-0001-rejects)
  - [A.3 Same source, different reading](#a3-same-source-different-reading)
  - [A.4 Model](#a4-model)
- [Appendix B: Checking the specification](#appendix-b-checking-the-specification)
  - [B.1 Running the Alloy module](#b1-running-the-alloy-module)
  - [B.2 Exploring the model](#b2-exploring-the-model)

## 1 Summary

This RFC defines Argdown, a plain-text language for reconstructing arguments and debates, independently of any implementation. It specifies four things. The **syntax** has two layers: a lexical layer, given in prose, turns the source text into tokens and resolves comments, includes and indentation; a syntactic layer, given as a W3C-style EBNF grammar, runs over those tokens. The **model** is an abstract data model, written as an Alloy specification. Its nodes are statements and arguments, and they are connected in three layers: an inferential layer of inferences from premises to a conclusion and undercuts of these inferences, a logical layer of relations such as equivalence and contradiction between statements, and a dialectical layer of supports and attacks. The model stores only what a document asserts. Everything that follows from it is derived, for example whether a support or attack is *anchored* in the declared logical relations or, for an attack, in an undercut. The **mapping from syntax to model** states, construct by construct, which model a document denotes. A document is well-formed if it parses and its model satisfies the model's constraints. The **diagnostics** are warnings and infos about well-formed models that are allowed but possibly flawed. The RFC deliberately leaves semantics open: logical relations have an intended reading, but consistency and entailment are left to extensions such as RFC 0002. Appendix A lists where the RFC departs from Argdown 2.x.

## 2 Argdown Syntax

The syntax is specified in two layers:

1. The **lexical layer**, specified in prose, turns the source text into a stream of tokens. It handles comments, line continuation and indentation.
2. The **syntactic layer**, specified as a grammar in [W3C-style EBNF](https://www.w3.org/TR/xml/#sec-notation), runs over that token stream.

Argdown is indentation-sensitive, so it is not context-free over raw characters. Indentation is therefore resolved in the lexical layer: the grammar sees `INDENT` and `DEDENT` tokens, never leading whitespace.

**Conformance.** An implementation conforms to this RFC if it accepts exactly the well-formed documents, maps each of them to the model it denotes, and reports the errors, warnings and infos specified here. How it gets there is up to the implementation: the token stream, the parse tree, error recovery, additional diagnostics and the rendering of inline markup are not prescribed. The two layers below define which documents are well-formed; an implementation need not be divided in the same way.

The `argdown` code blocks in this document are illustrative and non-normative. Where an example and a rule disagree, the rule governs.

### 2.1 Lexical layer

The lexer turns the source text into tokens in five steps: it splits the text into source lines, removes comments and sets data blocks aside, replaces include lines, groups the remaining lines into element lines, and emits tokens.

**1. Source lines.** The source text is split at line breaks into *source lines*. A source line is *blank* if it contains nothing but whitespace. The *indentation* of a non-blank source line is the whitespace before its first non-whitespace character, even if that character begins a comment.

If the first non-blank source line consists of three or more `=`, and a later source line does too, the source lines from the first to the next such line are *front matter*. Whitespace around the `=` is ignored. Front matter skips the following steps: the lexer emits `FM_OPEN`, one unchanged `YamlLine` for each source line in between, and `FM_CLOSE`. Anywhere else, `===` is plain text.

**2. Comments and data blocks.** Comments and data blocks are recognized together, from left to right: there are no comments in a data block and no data blocks in a comment. `//` up to the end of the line is a *line comment*; `/* … */` and the HTML comment `<!-- … -->` are *block comments*. A `//` or `/*` starts a comment only at the start of a source line or directly after whitespace: preceded by any other character, it is plain text. So `https://example.org` and `src/*.ts` contain no comment, while `[T]: text // note` ends in one. `<!--` starts a comment wherever it occurs, as in HTML and Markdown. A block comment ends at the first `*/` or `-->`, respectively.

Comments are removed. A line comment is removed up to, but not including, its line break. A block comment is removed from its opening `/*` or `<!--` through its closing `*/` or `-->`, line breaks included, so the source lines it spans become one: whatever follows the comment continues the source line on which the comment began, which keeps its indentation. A non-blank source line with nothing but whitespace left is a *comment-only line* and is dropped. It is not a blank line, and it neither starts nor ends an element line.

```argdown
[Nuclear]: We should build /* more on
this later */ more nuclear power plants,
// TODO: find a source
since demand for electricity keeps growing.
  /* objection */ <- [Waste]: Nuclear waste stays dangerous for millennia.
```

The block comment turns the first two source lines into one: `[Nuclear]: We should build  more nuclear power plants,`. The third source line is a comment-only line and is dropped, so the fourth continues the statement. The last source line has an indentation of two spaces, so `[Waste]` attacks `[Nuclear]`.

A *data block* is YAML in braces at the end of a source line: a `{`, its matching `}` and everything between them. Only whitespace, comments or, in an inference, the closing dashes may follow it. Any other `{` is plain text, and so is an escaped one (`\{`). Braces inside quoted YAML strings do not count.

A data block may span several source lines. The lexer emits it as a single `Data` token and does not look for anything else in it. Except in an inference, it ends its element line. If nothing but whitespace follows the `{` on its source line, the text between the braces MUST be a YAML block mapping; otherwise, the data block, including its braces, MUST be a YAML flow mapping.

```argdown
[Storage]: Deep geological storage is safe. {source: report}

[Waste]: Nuclear waste stays dangerous for millennia. {
source: report
pages: [12, 13]
}
```

**3. Includes.** A source line that, after comments are removed, consists of `@include(path)` and nothing else, apart from its indentation, is an *include line*. It is replaced by the source lines of the file at *path*, resolved relative to the directory of the file that contains the include line. Before replacement, the included file goes through steps 1–3 itself: its front matter is dropped, its comments are removed, and its own include lines are replaced. Each file is included at most once: an include line naming a file that the document or an earlier include line already contributes is removed. In particular, a file cannot include itself, directly or indirectly. A path that cannot be read is an error.

Included source lines keep their own indentation. The include line's indentation is ignored.

**4. Element lines.** The grammar works on *element lines*: lines in the grammar's sense, each holding one element, such as a heading, a relation, a PCS statement or a line of dashes. An element line consists of one or more source lines. A source line starts a new element line if it is the first non-blank source line after a blank line or after the start of the document, if it is a relation line as a whole (see [§2.2.2 Relation lists](#222-relation-lists)), or if, after its indentation, it begins with one of the following *markers*:

- a heading marker (`#`, `##`, …) followed by whitespace;
- a relation symbol followed by whitespace. If the source line is indented, the whitespace is optional, so `-[Cost]` is the same as `- [Cost]`. Only `_` and `==` always need it;
- a PCS label in parentheses. A number, such as `(1)`, is always a marker. Any other label, such as `(P1)`, is one only at the start of a block, directly after an argument header or an inference, or in a reconstruction whose first label is not a number either;
- two or more dashes (`--`);
- a list marker (`*` or a number followed by `.`) followed by whitespace;
- the beginning of a definition, `[Title]:` or `<Title>:`, unless the source line begins with a link.

After a relation symbol or a list marker, the end of the line counts as whitespace. Relation symbols are read as a whole: `->` is never `-` followed by `>`.

Any other source line is a *continuation line*. It is appended to the current element line with a single space, and its indentation is ignored. Whitespace at the end of a source line is dropped. A blank line ends the current element line. Markers are recognized after comments are removed, so `  /* objection */ <- [Waste]` begins with the marker `<-`.

**Inference lines.** An element line that begins with two or more dashes is an *inference line*. If its first source line consists of four or more dashes and nothing else, the inference line is complete: it is a *bare* inference. Otherwise, it runs up to its *closing dashes*, two or more dashes at the end of the same or a later source line. All source lines up to the closing dashes belong to it, even if they begin with a marker. A blank line or the end of the document before the closing dashes is an error. An escaped dash is not part of the closing dashes.

**Text that resembles a marker.** Text such as `#ecology`, `*really*`, `**not**` or `_very_` at the start of a source line is no marker, since the whitespace is missing, and the source line is a continuation line.

**Escapes.** A backslash keeps the character after it from being recognized. `\//` and `\/*` start no comment, since the `//` or `/*` is preceded by a backslash, not by whitespace, and `\<!--` starts none either. `\- and so on`, `\(2019) found` and `\2026. The` begin with no marker, so they are continuation lines. The backslash stays in the text and is removed later as an `Escape` (see [§2.2.7 Inline layer](#227-inline-layer)), leaving `//`, `- and so on`, and so on. Escapes are recognized in inline text and in inference specs. A data block has no escapes of its own: once it is open, a backslash in it belongs to the YAML.

```argdown
[Nuclear]: Nuclear power is safe. A study
\(2019) found few accidents per terawatt hour,
*far* fewer than for coal
\- and so on.
  <- [Waste]: Nuclear waste stays dangerous for millennia.
```

The first four source lines form one element line, the definition of `[Nuclear]`. Without the backslashes, `(2019)` would start a PCS statement and `-` an attack.

**5. Tokens.** The lexer emits:

- `FM_OPEN`, `YamlLine` and `FM_CLOSE` for front matter (step 1);
- `Data` for each data block (step 2);
- `NEWLINE` at the end of each element line, including the last one, even if the document does not end with a line break;
- `INDENT` and `DEDENT` for the indentation of child lines, as described below;
- `BLANK` for one or more consecutive blank lines, which separate blocks.

All other text is passed to the grammar character by character.

**Indentation.** Indentation matters only for *child lines*, element lines that begin with a relation symbol. It says which element a relation belongs to: a child line belongs to the nearest child line above it that is indented less or, if there is none, to the nearest element line above it that is not a child line. A child line's indentation is the number of spaces and tabs before its symbol; a tab counts as one space.

The lexer keeps track of the open indentation levels, starting from level 0:

- A child line that is indented more deeply than the current level opens a new level: the lexer emits `INDENT`. How much deeper does not matter.
- A child line indented as deeply as the current level is a sibling of the line before it. No token is emitted.
- A child line indented less deeply closes levels until it reaches one with the same indentation, emitting one `DEDENT` per closed level.
- If no open level has exactly its indentation, the child line closes levels until it reaches the deepest open level that is indented less deeply. It is then treated as if it were indented exactly as deeply as that level: it is a sibling of the lines at that level, and that level stays the current level. This raises a warning (see [§2.2.5 Syntactic constraints](#225-syntactic-constraints)). If that level is level 0, no element remains for the line to attach to, and the document is in error.

Any other element line (a heading, a PCS statement, a line of dashes, a list item), any blank line, and the end of the document close all open levels. So the relations under a PCS statement end at the next PCS statement or inference, and every block starts at level 0.

`INDENT` and `DEDENT` always stand between two element lines: after the `NEWLINE` of the line above and before the first token of the child line that opens or closes the level. When all open levels are closed, the lexer emits one `DEDENT` for each, directly after the last `NEWLINE` and before any `BLANK`.

```argdown
[Nuclear]: We should build more nuclear power plants.
  <- [Waste]: Nuclear waste stays dangerous for millennia.
    <+ [Storage]: Deep geological storage is safe.
  - [Cost]: Nuclear power is too expensive.
 <- [Delay]: Indented by one space.  // error
```

`[Waste]` opens a level (`INDENT`); `[Storage]` opens another (`INDENT`); `[Cost]` closes the level of `[Storage]` (`DEDENT`), so it is a sibling of `[Waste]` and attacks `[Nuclear]`. The last child line is an error: the only open level indented less deeply than one space is level 0.

A dedent that lands between two open levels is only a warning:

```argdown
[Nuclear]: We should build more nuclear power plants.
    <- [Waste]: Nuclear waste stays dangerous for millennia.
        <+ [Storage]: Deep geological storage is safe.
      - [Cost]: Nuclear power is too expensive.  // warning
      <+ [Jobs]: Nuclear power creates jobs.
```

No open level has six spaces, so `[Cost]` closes the level of `[Storage]` and joins the level of four spaces: it is a sibling of `[Waste]` and attacks `[Nuclear]`. The current level is still four spaces, so `[Jobs]`, at six spaces, opens a new level beneath `[Cost]`: it supports `[Cost]`, not `[Nuclear]`. Argdown 2.x resolves uneven dedents in the same way.

### 2.2 Syntactic layer

An Argdown document is a flat sequence of blocks. Sections are not nested in the grammar: a heading is a one-line block, as in Markdown. How headings determine sections is specified in [§4.5 Sections](#45-sections).

Two blocks are always separated by one or more blank lines.

```ebnf
/* Tokens emitted by the lexer (§2.1), not defined by this grammar:
   FM_OPEN    opening line of the front matter
   YamlLine   source line of the front matter
   FM_CLOSE   closing line of the front matter
   Data       data block: YAML in braces
   NEWLINE    end of an element line
   INDENT     opens an indentation level
   DEDENT     closes an indentation level
   BLANK      one or more consecutive blank lines */
S               ::= (#x20 | #x9)+
Char            ::= #x9 | [#x20-#x10FFFF]   /* any character except line breaks */

/* Document */
Document        ::= FrontMatter? BLANK? (Block (BLANK Block)*)? BLANK?
Block           ::= Heading | Reconstruction | RelationList | RelationTree | List

FrontMatter     ::= FM_OPEN YamlLine* FM_CLOSE

/* Headings: the level is the number of '#'; sections are derived */
Heading         ::= '#'+ S Inline (S? Data)? NEWLINE
```

```argdown
===
title: Energy policy
date: 2026-12-01
===

# Nuclear power {status: draft}

[Nuclear]: We should build more nuclear power plants.

## Safety

[Nuclear]
  - [Waste]: Nuclear waste stays dangerous for millennia.
```

This document has front matter and four blocks: two headings and two relation trees. The second heading is not nested in the first in the parse tree; [§4.5 Sections](#45-sections) specifies how the headings determine subdebates.

#### 2.2.1 Relation trees

A relation tree is a root element with an indented tree of dialectical relations beneath it. A bare definition such as `[T]: text` or `<A>: text` is a relation tree without children.

```ebnf
RelationTree    ::= Element (S? Data)? NEWLINE Children?
Children        ::= INDENT Relation+ DEDENT
Relation        ::= RelSymbol S? Element (S? Data)? NEWLINE Children?

RelSymbol       ::= Incoming | Outgoing | Symmetric
Incoming        ::= '<+' | '<-' | '<_' | '+' | '-' | '_'   /* child → parent; '<_', '_': legacy, see §2.2.5 */
Outgoing        ::= '+>' | '->' | '_>'                     /* parent → child; '_>': legacy, see §2.2.5 */
Symmetric       ::= '><' | '=='                            /* contradiction, equivalence */

Element         ::= StatementElement | FullPcsStatementRef (S? Tag)* | ArgumentElement
StatementElement ::= StatementDef | StatementRef (S? Tag)* | AnonStatement
ArgumentElement ::= ArgumentDef | ArgumentRef (S? Tag)*
StatementDef    ::= '[' StatementDefTitle ']:' (S? Inline)?
StatementRef    ::= '[' StatementRefTitle ']'
ArgumentDef     ::= '<' ArgumentDefTitle '>:' (S? Inline)?
ArgumentRef     ::= '<' ArgumentRefTitle '>'
FullPcsStatementRef ::= ArgumentRef '@' PcsLabel   /* PcsLabel: see §2.2.3 */
AnonStatement   ::= Inline          /* untitled statement */

/* Titles: plain characters, without escapes */
StatementDefTitle ::= Char+ - (Char* ']:' Char*)   /* ends at the first ']:' */
ArgumentDefTitle  ::= Char+ - (Char* '>:' Char*)   /* ends at the first '>:' */
StatementRefTitle ::= (Char - ']')+                /* ends at the first ']' */
ArgumentRefTitle  ::= (Char - '>')+                /* ends at the first '>' */
```

**Titles.** A title has at least one character and no escapes. The title of a definition ends at the first `]:` or `>:`, that of a reference at the first `]` or `>`. When two titles are the same is specified in [§4.2 Nodes](#42-nodes).

**Tags after a reference.** A reference may be followed by tags, as in `[Nuclear] #energy` or `<Climate>@1 #energy`. With any other text after it, the element is an anonymous statement (see [§2.2.4 Ambiguity resolution](#224-ambiguity-resolution)).

**Full PCS statement references.** A statement in a reconstruction can be referenced from anywhere in the document, even if it has no title. A *full PCS statement reference* consists of a reference to the argument, an `@` and the statement's PCS label (see [§2.2.3 Reconstructions](#223-reconstructions)), without whitespace in between. `<Climate>@1` refers to the statement (1) in the reconstruction of `<Climate>`:

```argdown
<Climate>

(1) Nuclear power is low-carbon.
(2) We need low-carbon power.
----
(3) We should build more nuclear power plants.

<Emissions>

(1) Nuclear plants burn no fossil fuels.
(2) Power plants that burn no fossil fuels are low-carbon.
----
(3) Nuclear plants are low-carbon.
  +> <Climate>@1

<Emissions>@3 == <Climate>@1
```

The conclusion of `<Emissions>` supports the first premise of `<Climate>`, and the last line says that the two statements are equivalent.

A full PCS statement reference can stand wherever a reference such as `[Nuclear]` can, except as a PCS statement or in a mention.

**Spaces.** The whitespace after a colon, a relation symbol or a PCS label and before data is optional, except where [§2.1 Lexical layer](#21-lexical-layer) requires it to recognize a marker. `[T]:text` is the same as `[T]: text`.

**Relation symbols.** The bare symbols `+` and `-` are shorthand for `<+` and `<-`. Incoming relations point from the child element to its parent; outgoing relations point from the parent to the child. The symmetric symbols `><` and `==` have no direction: they relate parent and child as members of a logical relation. The *parent* of a relation is the element on the line it is indented beneath. Which relations a tree yields is specified in [§4.3 Dialectical and logical relations](#43-dialectical-and-logical-relations).

```argdown
[Nuclear]: We should build more nuclear power plants.
  <+ <Climate>: Nuclear power is low-carbon.
    - <Lifecycle>: Mining and enrichment emit carbon too.
  - [Waste]: Nuclear waste stays dangerous for millennia. {source: report}
    <- [Storage]: Deep geological storage is safe.
  -> [Coal]: We should keep coal plants running.
  >< [Phase-out]: We should phase out nuclear power.
  == [Expand]: Nuclear capacity should grow.
```

Read line by line: the argument `<Climate>` supports `[Nuclear]`, and `<Lifecycle>` attacks `<Climate>`; `[Waste]` attacks `[Nuclear]` and `[Storage]` attacks `[Waste]`; `[Nuclear]` attacks `[Coal]` (an outgoing relation); `[Nuclear]` and `[Phase-out]` are contradictory, and `[Nuclear]` and `[Expand]` are equivalent. The data `{source: report}` belong to `[Waste]`, the element on their line.

#### 2.2.2 Relation lists

A relation list is a block of relation lines. Each line connects elements that are defined elsewhere, using infix relation symbols. There are two kinds of relation line:

- A **binary line** uses binary symbols. It may be a chain: each symbol relates the two elements next to it.
- An **n-ary line** uses a single n-ary symbol between all of its elements, and the whole line is one relation. There are two n-ary symbols: `|`, for exhaustiveness (at least one of the statements is true), and `!`, for exclusiveness (at most one of the statements is true).

```ebnf
RelationList    ::= RelationLine+
RelationLine    ::= BinaryLine | NaryLine
BinaryLine      ::= ElementRef (S BinarySymbol S ElementRef)+ NEWLINE
NaryLine        ::= NaryMember (S '|' S NaryMember)+ NEWLINE
                  | NaryMember (S '!' S NaryMember)+ NEWLINE
NaryMember      ::= StatementRef | FullPcsStatementRef
ElementRef      ::= StatementRef | FullPcsStatementRef | ArgumentRef
BinarySymbol    ::= '<+' | '<-' | '<_' | '+>' | '->' | '_>' | '><' | '=='   /* '<_', '_>': legacy, see §2.2.5 */
```

```argdown
[T1] >< [T2]
[T3] == [T4]
[T5] -> [T6]
[Thesis] <- [Objection] <- [Reply]
<Emissions>@3 == <Climate>@1
[Rain] | [Snow] | [Dry]
[Rain] ! [Snow] ! [Dry]
```

The fourth line is a chain; the fifth relates two PCS statements; the last two lines are n-ary lines. As the grammar shows, relation lines contain only references and no data, and they do not mix n-ary symbols with each other or with binary symbols. The bare symbols `+` and `-` are not binary symbols, since between two elements they have no direction.

#### 2.2.3 Reconstructions

A reconstruction is a premise-conclusion structure (PCS), optionally preceded by an argument header.

```ebnf
Reconstruction     ::= (ArgHeader BLANK?)? (PcsStatement+ Inference)+ PcsStatement
ArgHeader          ::= ArgumentElement (S? Data)? NEWLINE Children?
PcsStatement       ::= '(' PcsLabel ')' S? StatementElement (S? Data)? NEWLINE Children?
PcsLabel           ::= [A-Za-z0-9_]* [0-9]   /* ends with a digit: 1, P1, C_2 */

Inference          ::= InferenceLine InferenceUndercuts?
InferenceLine      ::= BareDashes NEWLINE
                     | Dashes S? (InferenceBody S?)? Dashes NEWLINE
BareDashes         ::= '----' '-'*
Dashes             ::= '--' '-'*             /* always a whole run of dashes */
InferenceBody      ::= InferenceSpec (S? Data)? | Data
InferenceSpec      ::= (Discharge | PcsStatementRef | SpecChar)+
SpecChar           ::= Escape | Char         /* plain text, no inline markup */
PcsStatementRef    ::= '@' PcsLabel          /* '@' not preceded by a letter, digit or '_' */
Discharge          ::= '-@' PcsLabel         /* at the start of the spec, or after whitespace, '(' or '[' */
InferenceUndercuts ::= INDENT InferenceUndercut+ DEDENT
InferenceUndercut  ::= ('<_' | '_') S? Element (S? Data)? NEWLINE Children?   /* ArgumentElement: legacy, see §2.2.5 */
```

```argdown
<Modus ponens>

(P1) P
  <+ <Supporting argument>
  - [Objection]: Not P.
(P2) If P then C
-- modus ponens --
(C1) C
  +> [Further claim]
  -> <Rival argument>
```

This reconstruction of `<Modus ponens>` has two premises, one inference and the conclusion (C1). Relations are attached to (P1) and (C1).

**PCS labels.** A PCS label consists of letters, digits and underscores and ends with a digit, so `(1)`, `(P1)` and `(C_2)` are PCS statements, while a line starting with `(Note)` or `(sic)` is not.

**Argument header.** The argument header may be separated from the first PCS statement by one or more blank lines (see [§2.2.4 Ambiguity resolution](#224-ambiguity-resolution)). Relations may be indented beneath it, as beneath any argument in a relation tree.

**Inferences.** An inference is either bare, a line of four or more dashes (`----`), or it has a spec, data or both between opening and closing dashes (`-- modus ponens --`). The closing dashes are the last run of dashes of the inference line. The dashes may stand on lines of their own (see Inference lines in [§2.1 Lexical layer](#21-lexical-layer)):

```argdown
(P1) P
(P2) If P then C
--
this follows from @P1 and @P2 by modus ponens
--
(C1) C
```

The *inference spec* is plain text describing the inference. It is not inline Markdown: tags, mentions, statement references and emphasis are not recognized in it. The only structure in a spec are PCS statement references and discharges. A *PCS statement reference* is an `@` directly followed by a PCS label, such as `@P1`. It refers to a labelled statement of the same reconstruction, not to a statement title. The label is the longest match of `PcsLabel`, so in `@P1,` and `@P1.` the label is `P1`. An `@` directly preceded by a letter, digit or underscore, as in `ann@example1`, does not start a reference. Outside inference specs, a PCS statement is referenced together with its argument, as in `<Climate>@1` (see [§2.2.1 Relation trees](#221-relation-trees)).

Escapes work in a spec as in inline text (see Escapes in [§2.1 Lexical layer](#21-lexical-layer)). In a spec, they are needed for a literal `{` that would otherwise start the data, for a literal `\`, and for a literal `@` before a label: `\@P1` is the text `@P1`.

```argdown
(1) P
(2) If P then Q
-- modus ponens from @1 and @2, written \{MP\} in \@1's source {logic: propositional} --
(3) Q
```

The spec of this inference is the text "modus ponens from @1 and @2, written {MP} in @1's source", with two PCS statement references, to (1) and (2). The data `{logic: propositional}` belong to the inference.

**Discharging assumptions.** Some arguments assume a statement only for the sake of the argument: a conditional proof assumes *A*, derives *C* and concludes that if *A* then *C*; a reductio assumes a statement to refute it. The inference that no longer rests on the assumption *discharges* it. A *discharge* is written `-@` directly followed by the PCS label of the assumption:

```argdown
<Conditional proof>

(1) A
(2) If A then B
(3) If B then C
-----
(4) C
-- conditional proof, -@1 --
(5) If A then C
```

The second inference discharges (1). The argument's premises are (2) and (3); it does not assume (1).

A discharge stands at the start of the spec or after whitespace, `(` or `[`. Anywhere else, the `-` is plain text, so `@1-@3` contains two PCS statement references and no discharge. A discharge is not a PCS statement reference: it does not make the assumption a premise of the inference. `-\@1` is plain text.

**Relations.** Relations may be attached to the argument header, where their parent is the argument, and to PCS statements, where it is the statement, not the argument. An inference may be followed by indented *undercuts*, written `<_` or, for short, `_`, followed by a statement. An undercut challenges the step from the premises to the conclusion, and its target is the inference. Nothing else may be indented beneath an inference.

```argdown
<A>

(1) s1
(2) s2
-----
  <_ [B]
(3) s3
```

Here statement B undercuts the inference from (1) and (2) to (3) (see [§4.4 Arguments and inferences](#44-arguments-and-inferences)). An undercut beneath an inference may also be written beneath the inference's conclusion, the statement directly after the inference. This is convenient when the conclusion carries other relations as well. The following is equivalent to the example above:

```argdown
<A>

(1) s1
(2) s2
-----
(3) s3
  <_ [B]
```

An undercut beneath a conclusion thus targets the inference, never the statement. Beneath any other PCS statement, it is an error (see [§2.2.5 Syntactic constraints](#225-syntactic-constraints)).

How an inference's premises and conclusion are determined is specified in [§4.4 Arguments and inferences](#44-arguments-and-inferences).

#### 2.2.4 Ambiguity resolution

The grammar is ambiguous in a few places, mostly because almost any element line could also be the text of an anonymous statement. The ambiguities are resolved as follows.

1. **Relation lines take precedence.** An element line that matches `RelationLine` as a whole is a relation line, even though it would also match an anonymous statement whose text contains references. So `[A] -> [B]` is never the text of an anonymous statement.

2. **Definitions and references take precedence over anonymous statements.** An element, in a relation tree or a PCS statement, that matches `StatementDef`, `StatementRef`, `FullPcsStatementRef`, `ArgumentDef` or `ArgumentRef` is that element: `[T]: text` defines a statement, and `[T]`, `<A>@1` or `<A>`, alone or followed by tags only, is a reference. An element that begins with a link, such as `[text](url)`, is an anonymous statement. Any other element that begins with `[…]` or `<…>` but matches none of these is an anonymous statement:

   ```argdown
   [Nuclear] is overrated.
     <- <Climate>
   ```

   The first line is an anonymous statement with the text "[Nuclear] is overrated.", and `<Climate>` attacks that statement, not `[Nuclear]`. An author who meant to define `[Nuclear]` needs the colon: `[Nuclear]: Nuclear power is overrated.`

3. **An argument header belongs to the reconstruction that follows it.** A header also matches a relation tree. An argument element at the root of a block, with or without relations indented beneath it, followed by a PCS statement, directly or after blank lines, is the header of that reconstruction, not a separate block:

   ```argdown
   <Climate>
     - [Mining]: Uranium mining emits carbon.

   (1) Nuclear power is low-carbon.
   (2) We need low-carbon power.
   ----
   (3) We should build more nuclear power plants.
   ```

   `[Mining]` attacks `<Climate>`, and the reconstruction is that of `<Climate>`.

4. **Brackets in inline content are plain text.** Inline content contains no statement or argument references. Square and angle brackets in it are plain text unless they belong to a mention (`@[T]`, `@<T>`) or a link (`[text](url)`):

   ```argdown
   [T]: The following [box] is not a reference, and neither is <this>.
   ```

   The text of `[T]` contains `[box]` and `<this>` as plain text; the statement has no relation to a statement `[box]` or an argument `<this>`, and neither node is created.

5. **Markers take precedence over anonymous statements.** An element line that begins with a marker (see [§2.1 Lexical layer](#21-lexical-layer)) is never a relation tree with an anonymous statement at its root. So `# Safety` is a heading, `* Check the figures.` is a list item, and a single line `(1) We should act.` is an error, since it is not part of a complete reconstruction.

6. **Special forms take precedence over plain text.** In inline content and in inference specs, a character is plain text (`Text`, or `Char` in `SpecChar`) only if no other alternative matches at its position. Tags, links and PCS labels extend as far as possible. Whitespace at the beginning or end of inline content or of a spec is not part of it.

#### 2.2.5 Syntactic constraints

The following constraints are part of the syntax, on top of the grammar. They come in three severities:

- An **error** makes the document syntactically ill-formed.
- A **warning** leaves the document well-formed. The parser resolves the problem as specified and reports it.
- An **info** leaves the document well-formed as well. It marks legacy syntax that is supported only for compatibility with Argdown 2.x. The parser reads it as specified and reports it.

| Constraint | Severity | Resolution |
|---|---|---|
| **PCS labels are unique.** No two statements in the same reconstruction have the same PCS label. | error | — |
| **Undercuts do not target statements.** An undercut (`<_` or `_`) is never indented beneath a statement, except beneath the PCS statement directly after an inference, where it targets the inference. Nor is a statement the child of `_>` or, in a relation line, the target of an undercut (`y` in `x _> y`, `x` in `x <_ y`). | error | — |
| **Logical relations relate statements.** Both sides of `><` and `==`, in a relation tree or a relation line, are statements. | error | — |
| **N-ary members are distinct.** No statement is denoted by more than one reference in an n-ary line. | error | — |
| **PCS statement references and discharges point backwards.** Every PCS statement reference `@L` and every discharge `-@L` names the label `L` of a statement in the same reconstruction that comes before the inference. | error | — |
| **Full PCS statement references resolve.** Every full PCS statement reference `<A>@L` names the label `L` of a statement in the reconstruction of `<A>`, which may stand before or after the reference. If there are several reconstructions of `<A>`, the first one counts. | error | — |
| **Premises are used.** Every PCS statement that is not the conclusion of an inference is a premise of at least one inference in the same reconstruction (see [§4.4 Arguments and inferences](#44-arguments-and-inferences)). | warning, for each unused statement | The statement is mapped as usual, but it is not a premise of the argument. |
| **Arguments are defined once.** No argument title has more than one `ArgumentDef`. | warning, for each later definition | The first definition determines the gist; later gists are ignored. |
| **Arguments are reconstructed once.** No argument title heads more than one reconstruction. | warning, for each later reconstruction | The first reconstruction determines the argument's inferences; later ones contribute none. |
| **Indentation is consistent.** The child lines of a block do not mix tabs and spaces in their indentation. | warning, for each block | Each tab counts as one space (see Indentation in [§2.1 Lexical layer](#21-lexical-layer)). |
| **Dedents return to an open level.** A child line indented less deeply than the current level is indented exactly as deeply as an open level. | warning, for each such child line | The line joins the deepest open level indented less deeply than it (see Indentation in [§2.1 Lexical layer](#21-lexical-layer)). If that is level 0, the document is in error instead. |
| **Undercuts do not target arguments.** No undercut symbol (`<_`, `_` or `_>`) has an argument as its target, in a relation tree, beneath an argument header or in a relation line. | info, for each such symbol | Legacy syntax. The symbol is read as the attack symbol of the same direction: `<_` as `<-`, `_` as `-`, and `_>` as `->`. |
| **Undercutters are statements.** The element of an undercut beneath an inference, or beneath its conclusion, is a statement, not an argument. | info, for each such argument | Legacy syntax. The undercut is read as an attack from the argument on the argument of the reconstruction. If the attacking argument is reconstructed, its main conclusion also undercuts the inference; otherwise, the inference is not recorded. |

Each of the following snippets violates one error constraint, in the order of the table.

```argdown
(1) P
(1) If P then Q
----
(2) Q
```

```argdown
[Nuclear]: We should build more nuclear power plants.
  <_ <Lifecycle>
```

```argdown
<Climate> >< [Nuclear]
```

```argdown
[Rain] | [Snow] | [Rain]
```

```argdown
(1) P
-- follows from @2 --
(2) Q
```

```argdown
[Nuclear]: We should build more nuclear power plants.
  <+ <Climate>@4

<Climate>

(1) Nuclear power is low-carbon.
(2) We need low-carbon power.
----
(3) We should build more nuclear power plants.
```

The following snippet is well-formed but raises a warning for (P2), which the inference does not reference. The argument's only premise is (P1).

```argdown
(P1) P
(P2) If P then C
-- by modus ponens from @P1 --
(C1) C
```

The following snippet is well-formed but raises two warnings, for the second definition and the second reconstruction of `<Climate>`. `<Climate>` keeps the first gist and the inference of the first reconstruction; the second reconstruction still yields its statements.

```argdown
<Climate>: Nuclear power is low-carbon.

<Climate>: Nuclear power emits little carbon.

<Climate>

(1) P
----
(2) Q

<Climate>

(1) R
----
(2) S
```

#### 2.2.6 Lists

```ebnf
List            ::= ListItem+
ListItem        ::= ('*' | Number '.') S Element (S? Data)? NEWLINE Children?
Number          ::= [0-9]+
```

```argdown
* [Nuclear]: We should build more nuclear power plants.
* [Waste]: Nuclear waste stays dangerous for millennia.
* <Climate>: Nuclear power is low-carbon.
```

A list item contains an element, which may have data and relations, as in a relation tree. The elements mean the same as outside a list: the list itself, its numbers and its order do not contribute to the model. Lists are not nested, so the indentation of an item has no meaning.

#### 2.2.7 Inline layer

```ebnf
Inline          ::= (Tag | Mention | Link | Escape | Text)+
Text            ::= Char            /* where no other alternative matches */
Escape          ::= '\' Char        /* the escaped character is plain text */
Link            ::= '[' [^#x5D]+ ']' '(' [^)]+ ')'   /* Markdown inline link */
Tag             ::= '#' (Word | '(' [^)]+ ')')
Word            ::= ([A-Za-z0-9_] | '-' | [#xA0-#xD7FF] | [#xF900-#xFDCF] | [#xFDF0-#xFFEF])+
Mention         ::= '@' (StatementRef | ArgumentRef)
```

```argdown
[Waste]: Nuclear waste stays dangerous for *millennia*,
which even @[Storage] concedes. #ecology #(long term)
  <- [Storage]: **Deep** geological storage is safe, \#notatag. {confidence: 0.8}
```

The text of `[Waste]` has a mention of `[Storage]` and the tags `ecology` and `long term`. The escaped `\#notatag` is plain text. The data `{confidence: 0.8}` are properties of `[Storage]`.

**Emphasis.** Markers of bold and italic text, such as `*` and `_`, have no meaning in the grammar: they are plain text and remain in the statement's text or the argument's gist. A renderer SHOULD display them as emphasis by the rules of [CommonMark](https://spec.commonmark.org).

**Links and tags.** The text of a link ends at the first `]` and its URL at the first `)`, so links do not nest, and a `)` in a URL has to be written as `%29`. There are no tags or mentions inside a link. A tag ends at whitespace and at ASCII punctuation other than `_` and `-`: `#ecology.` is the tag `ecology`, followed by a period.

Inline content contains no references: brackets in it are plain text unless they belong to a mention or a link (see [§2.2.4 Ambiguity resolution](#224-ambiguity-resolution)).

Shortcodes such as `.v.` or `:v:` are plain text as well. A renderer MAY display them as symbols, such as `∨`; which shortcodes it knows is up to the tool.

## 3 Argdown Model

The Argdown model is the abstract data model of Argdown, together with its well-formedness constraints, written as an [Alloy](https://alloytools.org) specification. All Alloy blocks in this document, read in order, form a single Alloy module. The `run` and `check` commands of [Appendix B: Checking the specification](#appendix-b-checking-the-specification) are part of that module, but not of the specification: they only test it.

The model is presented layer by layer. Each section has the same three parts:

| Part | Alloy construct | Content |
|---|---|---|
| **Signatures** | `sig` and its fields | entities and their properties |
| **Derivations** | `fun`, `pred` | derived structure and helpers; computed, never stored |
| **Constraints** | `fact` | well-formedness (errors): every Alloy instance is a well-formed model |

The model stores only what has been asserted, never what follows from it. Everything that can be computed from asserted content, such as the roles of statements within an argument, the nesting of subdebates, or whether a dialectical relation is anchored, is a derivation.

Constraints that already follow from the signatures are listed at the start of each Constraints part. Warnings and infos about well-formed models are specified separately, in [§5 Diagnostics](#5-diagnostics).

The *entities* of a model are its debate, nodes, inferences, undercuts, logical relations, dialectical relations and subdebates. Every entity has its own identity and may carry arbitrary metadata. Labels, Markdown strings, tags and metadata properties are *values*: they have no identity of their own and carry no metadata. Extensions of the model MAY add further entities.

Values are opaque here. They are atoms, and only whether they are present matters. The one exception is the empty label, which is a distinguished atom.

### 3.1 Preliminaries

#### 3.1.1 Signatures

Every entity extends `Entity`, which gives it its metadata. A metadata property is an opaque value, for example a key-value pair from a YAML data block.

A model holds exactly one debate. Since an Alloy instance is one model, the debate needs no fields of its own: every entity in the instance belongs to it. Extensions MAY add auxiliary signatures that do not extend `Entity`; their atoms are not part of the model. A collection of several debates is a collection of several models.

```alloy
-- Everything that has identity in a model. Every entity may carry
-- metadata.
abstract sig Entity {
  properties: set Property
}

-- The single top-level container. Document-level metadata, such as
-- title, authors and date, are properties of the debate.
one sig Debate extends Entity {}

-- Opaque values: metadata properties, display names, inline-Markdown
-- strings and tags.
sig Property, Label, Markdown, Tag {}

-- The empty string, as a label.
one sig EmptyLabel extends Label {}
```

#### 3.1.2 Derivations

None.

#### 3.1.3 Constraints

By construction:

- The model holds exactly one debate (`one sig Debate`).

### 3.2 Nodes

#### 3.2.1 Signatures

Nodes are statements and arguments. Identity is separate from labels: in Alloy, identity is atom identity, so every entity has its own identifier, while labels are display names that need not be unique. Every node has exactly one label, which may be empty.

```alloy
-- A node is a statement or an argument. Every node has a label,
-- possibly empty, and may carry tags.
abstract sig Node extends Entity {
  label: one Label,  -- display name, not necessarily unique
  tags:  set Tag
}

-- A statement is atomic: two formulations are two statements. Whether
-- they are equivalent is expressed, if at all, by a logical relation.
sig Statement extends Node {
  text: lone Markdown  -- optional, may contain inline Markdown
}

-- An argument. Its premise-conclusion structure is the set of
-- inferences it references; an argument without inferences is *sketched*.
-- The main conclusion is not stored: it is the single final conclusion
-- of the inferences (see the inferential layer).
sig Argument extends Node {
  gist:       lone Markdown,
  inferences: set Inference  -- shared, global inference entities
}
```

#### 3.2.2 Derivations

None.

#### 3.2.3 Constraints

By construction:

- No entity is both a statement and an argument, or a node and a relation: signatures that extend the same parent are disjoint.
- Every entity has a unique identifier: its atom. Every entity may carry metadata: it extends `Entity`.

```alloy
-- A statement has a non-empty label, a text, or both.
fact statementHasContent {
  all s: Statement | s.label != EmptyLabel or some s.text
}
```

### 3.3 Inferential layer

#### 3.3.1 Signatures

An inference links one conclusion to two sets of statements: the premises it uses, of which there is at least one, and the assumptions it discharges, usually none. Inferences are entities, so duplicates, inferences shared between arguments, and inferences that no argument references are all allowed.

```alloy
sig Inference extends Entity {
  premises:   some Statement,  -- non-empty set of statements
  discharges: set Statement,   -- discharged assumptions, possibly none
  conclusion: one Statement    -- exactly one statement
}
```

An undercut links a statement, the *undercutter*, to an inference. It asserts that, if the undercutter holds, the inference from the premises to the conclusion is blocked. It denies neither the premises nor the conclusion. An undercut is a primitive: it is asserted, not derived from anything else in the model.

```alloy
sig Undercut extends Entity {
  undercutter: one Statement,
  inference:   one Inference
}
```

#### 3.3.2 Derivations

The roles of statements within an argument are derived from the argument's inferences *I(a)* alone.

```alloy
-- All statements that occur in an argument's inferences I(a).
fun statementsOf[a: Argument]: set Statement {
  a.inferences.premises + a.inferences.conclusion
}

-- Final conclusions: statements in I(a) that no inference in I(a) uses as a premise.
fun finalConclusionsOf[a: Argument]: set Statement {
  statementsOf[a] - a.inferences.premises
}

-- Intermediate conclusions: all other conclusions of inferences in I(a).
fun intermediateConclusionsOf[a: Argument]: set Statement {
  a.inferences.conclusion - finalConclusionsOf[a]
}
```

The statements that no inference in *I(a)* concludes are where the argument starts. A statement *s* *depends on* such a statement *x* if *s* is *x*, or if *s* is derived from *x* by a chain of inferences none of which discharges *x*. The argument's *premises* are the statements its main conclusion depends on. If nothing is discharged, these are normally all the statements it starts from; an assumption that is discharged on the way to the main conclusion is not a premise.

```alloy
-- s -> x is in dependsOn[a] iff, within a, s depends on x.
fun dependsOn[a: Argument]: Statement -> Statement {
  { s: statementsOf[a], x: statementsOf[a] - a.inferences.conclusion |
      x in s.*(~conclusion.((a.inferences - discharges.x) <: premises)) }
}

-- Premises: the statements that the final conclusion depends on.
fun premisesOf[a: Argument]: set Statement {
  finalConclusionsOf[a].(dependsOn[a])
}
```

The shape of *I(a)* is described by a single relation between the argument's inferences: one inference *feeds* another if its conclusion is a premise of the other. The relation is scoped to one argument: since inferences are shared, the global inferential layer may contain cycles even though no single argument does.

```alloy
-- i feeds j (within a) if i's conclusion is one of j's premises.
fun feeds[a: Argument]: Inference -> Inference {
  { i, j: a.inferences | i.conclusion in j.premises }
}

-- I(a) is feed-connected: any two inferences are linked by a chain of
-- `feeds` steps, followed in either direction. Sharing a premise alone
-- does not link two inferences.
pred feedConnected[a: Argument] {
  all disj i, j: a.inferences | j in i.^(feeds[a] + ~(feeds[a]))
}
```

Two relations extend the roles of statements in an argument to all nodes: each node *gives* and *assumes* statements. A statement plays both roles for itself.

| Node | gives | assumes |
|---|---|---|
| statement *s* | *s* itself | *s* itself |
| reconstructed argument *a* | its main conclusion | its premises |
| sketched argument *a* | nothing | nothing |

A sketched argument has no inferences, so it gives and assumes nothing. A discharged assumption that is not a premise is not assumed by the argument: a support or attack of it concerns only that statement, not the argument. Inherited relations (see [§3.5 Dialectical layer](#35-dialectical-layer)) and [§3.6 Anchoring](#36-anchoring) rest on these two relations.

```alloy
-- What a node gives: an argument its main conclusion, a statement itself.
fun gives: Node -> Statement {
  { a: Argument, s: Statement | s in finalConclusionsOf[a] } + (Statement <: iden)
}

-- What a node assumes: an argument its premises, a statement itself.
fun assumes: Node -> Statement {
  { a: Argument, s: Statement | s in premisesOf[a] } + (Statement <: iden)
}
```

#### 3.3.3 Constraints

By construction:

- Every inference has a non-empty set of premises and exactly one conclusion (the multiplicities `some` and `one`).
- Every undercut has exactly one statement as its undercutter and targets exactly one inference.

Two facts constrain the shape of a reconstructed argument's premise-conclusion structure. Together they make the main conclusion well defined.

```alloy
-- The inferences of an argument are feed-connected.
-- (This holds trivially for a sketched argument.)
fact argumentsFeedConnected {
  all a: Argument | feedConnected[a]
}

-- A reconstructed argument has exactly one final conclusion,
-- which is its main conclusion.
fact oneFinalConclusion {
  all a: Argument | some a.inferences implies one finalConclusionsOf[a]
}
```

An inference can only discharge what its premises rest on.

```alloy
-- For every assumption that an inference of an argument discharges,
-- there is a premise of the inference that depends on it.
fact dischargesAreGrounded {
  all a: Argument, i: a.inferences |
    i.discharges in i.premises.(dependsOn[a])
}
```

It follows that a conclusion of one of the argument's inferences cannot be discharged, nor can an assumption on which no premise of the inference depends any more.

### 3.4 Logical layer

#### 3.4.1 Signatures

A logical relation is an undirected hyperedge with a set of member statements. The `type` of a logical relation is its subsignature.

Each type has a fixed intended reading, which says which truth values its members may take together:

| Type | Members | Intended reading |
|---|---|---|
| `equivalent` | exactly 2 | both are true, or both are false |
| `contradictory` | exactly 2 | exactly one is true |
| `exclusive` | 2 or more | at most one is true |
| `exhaustive` | 2 or more | at least one is true |

Constraints and diagnostics rely on these readings only through structural patterns. A full semantics, with consistency and entailment, is not part of this definition.

```alloy
abstract sig LogicalRelation extends Entity {
  members: set Statement
}

sig Equivalent    extends LogicalRelation {}  -- A ↔ B
sig Contradictory extends LogicalRelation {}  -- A ↔ ¬B
sig Exclusive     extends LogicalRelation {}  -- at most one member is true
sig Exhaustive    extends LogicalRelation {}  -- at least one member is true
```

#### 3.4.2 Derivations

```alloy
-- Two logical relations have the same type.
pred sameLogicalType[l1, l2: LogicalRelation] {
  (l1 + l2) in Equivalent or (l1 + l2) in Contradictory
    or (l1 + l2) in Exclusive or (l1 + l2) in Exhaustive
}
```

Two relations between statements are derived from the logical relations: equivalence and conflict. Two statements are asserted to be equivalent if they are the members of an `equivalent` relation, and asserted to conflict if they are both members of a `contradictory` or `exclusive` relation.

```alloy
-- s1 and s2 are the two members of an `equivalent` relation.
fun assertedEquivalence: Statement -> Statement {
  { s1, s2: Statement | some e: Equivalent | e.members = s1 + s2 }
}

-- s1 and s2 are distinct members of the same `contradictory` or
-- `exclusive` relation.
fun assertedConflict: Statement -> Statement {
  { s1, s2: Statement |
      s1 != s2 and some l: Contradictory + Exclusive | s1 + s2 in l.members }
}
```

A statement is equivalent to itself and to every statement it is linked to by a chain of `equivalent` relations. Conflict is closed under equivalence: if *s1* is equivalent to a statement that is asserted to conflict with a statement equivalent to *s2*, then *s1* conflicts with *s2*. Both rules respect the intended readings of the logical relations.

```alloy
-- s1 and s2 are equivalent: they are identical, or linked by a chain of
-- `equivalent` relations.
fun equivalence: Statement -> Statement {
  (Statement <: iden) + ^assertedEquivalence
}

-- s1 conflicts with s2: s1 is equivalent to some statement that is
-- asserted to conflict with a statement equivalent to s2.
fun conflicts: Statement -> Statement {
  equivalence.assertedConflict.equivalence
}
```

#### 3.4.3 Constraints

By construction:

- The members of a logical relation are distinct statements, so no logical relation connects a statement to itself (`members` is a set).

```alloy
-- Logical relations have the required number of members.
fact logicalArity {
  all l: Equivalent + Contradictory | #l.members = 2
  all l: Exclusive + Exhaustive     | #l.members >= 2
}
```

### 3.5 Dialectical layer

#### 3.5.1 Signatures

A dialectical relation is a directed edge from a node to a node. Again, the `type` is the subsignature.

Supports and attacks may target any node. An undercut is not a dialectical relation: it targets an inference and belongs to the inferential layer (see [§3.3 Inferential layer](#33-inferential-layer)).

```alloy
abstract sig DialecticalRelation extends Entity {
  source: one Node,
  target: one Node
}

sig Support extends DialecticalRelation {}
sig Attack  extends DialecticalRelation {}
```

#### 3.5.2 Derivations

```alloy
-- Two dialectical relations have the same type.
pred sameDialecticalType[r1, r2: DialecticalRelation] {
  (r1 + r2) in Support or (r1 + r2) in Attack
}
```

A node *inherits* the supports and attacks of the statements it gives and assumes. An argument inherits the outgoing relations of its main conclusion and the incoming relations of its premises; a statement inherits the relations of the statements equivalent to it.

```argdown
[Storage]: Deep geological storage is safe.
  +> [Waste]: Nuclear waste can be managed.

<Manageable>

(1) [Waste]
(2) If nuclear waste can be managed, nuclear power is safe.
-----
(3) [Safe]: Nuclear power is safe.
  -> [Risky]: Nuclear power is too risky.
```

`[Storage]` supports a premise of `<Manageable>`, so it inherits a support of `<Manageable>`. The main conclusion of `<Manageable>` attacks `[Risky]`, so `<Manageable>` inherits an attack on `[Risky]`. The same holds if (1) is written `[Waste]: Nuclear waste can be managed.`, which defines a new statement equivalent to the first (see [§4.2 Nodes](#42-nodes)).

Inheritance re-reads a single asserted relation; it never chains two of them. Whether `[A] +> [B] +> [C]` makes A support C depends on how support is read, which this definition leaves open.

```alloy
-- n1 -> n2 is in inheritedSupports iff no support from n1 to n2 is
-- asserted, but one is asserted
--   from n1, or from a statement equivalent to what n1 gives,
--   to n2, or to a statement equivalent to what n2 assumes.
fun inheritedSupports: Node -> Node {
  { n1, n2: Node | n1 != n2
      and (some r: Support | r.source in n1 + n1.gives.equivalence
                         and r.target in n2 + n2.assumes.equivalence)
      and (no r: Support | r.source = n1 and r.target = n2) }
}

-- n1 -> n2 is in inheritedAttacks iff the same holds for attacks.
fun inheritedAttacks: Node -> Node {
  { n1, n2: Node | n1 != n2
      and (some r: Attack | r.source in n1 + n1.gives.equivalence
                        and r.target in n2 + n2.assumes.equivalence)
      and (no r: Attack | r.source = n1 and r.target = n2) }
}
```

#### 3.5.3 Constraints

```alloy
-- No dialectical relation connects a statement to itself.
fact noStatementSelfLoop {
  all r: DialecticalRelation | r.source in Statement implies r.source != r.target
}
```

### 3.6 Anchoring

Anchoring connects the three layers. The dialectical layer is asserted independently of the inferential and logical layers: a support or attack is a primitive, not a consequence of anything else in the model. Anchoring asks whether the rest of the model backs it up. A support or attack is *anchored* if it is anchored in a *logical fact*, an equivalence or conflict between statements that follows from the logical relations declared in the model. An attack may also be anchored in an *undercut*.

Anchoring lifts the equivalence and conflict of statements, derived in the logical layer, to nodes: a source supports (attacks) a target if what the source gives is equivalent to (conflicts with) something the target assumes. A source also attacks an argument if what it gives undercuts one of the argument's inferences.

Anchoring is derived, never stored. It covers supports and attacks. Undercuts may anchor an attack, but are not anchored themselves. Anchoring adds no entities and no constraints; it consists of derivations only.

#### 3.6.1 Anchored relations

Anchoring in logical facts compares what a source *gives* with what a target *assumes* (see [§3.3 Inferential layer](#33-inferential-layer)).

A *logical fact* is the fact that two statements are equivalent, or that they conflict, as derived in [§3.4 Logical layer](#34-logical-layer). A logical fact may be complex: it may rest on several logical relations, such as a chain of `equivalent` relations. (The term is unrelated to Alloy's `fact`, which states a constraint; this document always writes "logical fact" in full.)

A support from *n1* to *n2* is *anchored in* the logical fact that *c* is equivalent to *p*, for any statements *c* and *p* such that *n1* gives *c* and *n2* assumes *p*. An attack from *n1* to *n2* is anchored in the logical fact that *c* conflicts with *p*, under the same condition. A relation may be anchored in several logical facts. In Alloy, each logical fact is represented by the pair *c* → *p*.

```alloy
-- The logical facts a support from n1 to n2 is anchored in, as pairs
-- c -> p: n1 gives c, n2 assumes p, and c is equivalent to p.
fun supportAnchoredIn[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & equivalence
}

-- The logical facts an attack from n1 to n2 is anchored in, as pairs
-- c -> p: n1 gives c, n2 assumes p, and c conflicts with p.
fun attackAnchoredIn[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & conflicts
}
```

An attack from *n1* to an argument *n2* is *anchored in* an undercut of one of *n2*'s inferences if *n1* gives a statement equivalent to the undercutter.

```alloy
-- The undercuts an attack from n1 to n2 is anchored in: n1 gives a
-- statement equivalent to the undercutter, and n2 contains the inference.
fun attackAnchoredInUndercut[n1, n2: Node]: set Undercut {
  { u: Undercut | u.undercutter in n1.gives.equivalence
              and u.inference in (n2 & Argument).inferences }
}
```

```argdown
<Climate>

(1) Nuclear power is low-carbon.
-----
  <_ [Alternatives]
(2) We should build more nuclear power plants.

<Renewables>

(1) Wind and solar power are low-carbon and cheaper than nuclear power.
-----
(2) [Alternatives]: There are cheaper low-carbon alternatives to nuclear power.

<Renewables> -> <Climate>
```

`[Alternatives]` does not conflict with the premise of `<Climate>`, but undercuts its inference. Since `[Alternatives]` is the main conclusion of `<Renewables>`, the attack from `<Renewables>` to `<Climate>` is anchored in this undercut.

A support between two distinct nodes is anchored if it is anchored in some logical fact, and an attack if it is anchored in some logical fact or undercut. A relation from a node to itself is never anchored.

```alloy
-- n1 -> n2 is in anchoredSupports iff a support from n1 to n2 is anchored.
fun anchoredSupports: Node -> Node {
  { n1, n2: Node | n1 != n2 and some supportAnchoredIn[n1, n2] }
}

-- n1 -> n2 is in anchoredAttacks iff an attack from n1 to n2 is anchored.
fun anchoredAttacks: Node -> Node {
  { n1, n2: Node | n1 != n2
      and (some attackAnchoredIn[n1, n2] or some attackAnchoredInUndercut[n1, n2]) }
}
```

So an attack on an argument is anchored only through the argument's premises or inferences. A rebuttal of an argument's main conclusion is anchored as an attack on that statement.

#### 3.6.2 Promised relations

Only logical facts and undercuts anchor a relation. A dialectical relation between statements never anchors another dialectical relation, but it may *promise* it.

```argdown
<Manageable>

(1) Nuclear waste can be managed.
-----
(2) [Safe]: Nuclear power is safe.

<Expand>

(1) [Build]: We may build new nuclear power plants.
-----
(2) We should expand nuclear power.

[Safe] +> [Build]
<Manageable> +> <Expand>
```

The support from `[Safe]` to `[Build]` promises the support from `<Manageable>` to `<Expand>`: if the first is anchored, so is the second. A support between statements stands for an argument from the one to the other that has not been made explicit. Once that argument is made explicit, with `[Safe]` as a premise and `[Build]` as its main conclusion, the supports from `<Manageable>` to the new argument and from the new argument to `<Expand>` are both anchored.

A support from *n1* to *n2* is *promised in* the pair of statements *c* and *p* if *n1* gives *c*, *n2* assumes *p*, and a support is asserted from a statement equivalent to *c* to a statement equivalent to *p*. The same holds for attacks.

```alloy
-- c -> p: a support (an attack) from statement c to statement p is asserted.
fun statementSupports: Statement -> Statement {
  { c, p: Statement | some r: Support | r.source = c and r.target = p }
}

fun statementAttacks: Statement -> Statement {
  { c, p: Statement | some r: Attack | r.source = c and r.target = p }
}

-- The pairs c -> p a support from n1 to n2 is promised in.
fun supportPromisedIn[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & equivalence.statementSupports.equivalence
}

-- The pairs c -> p an attack from n1 to n2 is promised in.
fun attackPromisedIn[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & equivalence.statementAttacks.equivalence
}
```

A support or attack between two distinct nodes, at least one of which is an argument, is promised if it is promised in some pair of statements.

```alloy
-- n1 -> n2 is in promisedSupports iff a support from n1 to n2 is promised.
fun promisedSupports: Node -> Node {
  { n1, n2: Node | n1 != n2 and some (n1 + n2) & Argument
      and some supportPromisedIn[n1, n2] }
}

-- n1 -> n2 is in promisedAttacks iff an attack from n1 to n2 is promised.
fun promisedAttacks: Node -> Node {
  { n1, n2: Node | n1 != n2 and some (n1 + n2) & Argument
      and some attackPromisedIn[n1, n2] }
}
```

A promised relation that is not asserted is an inherited relation (see [§3.5.2 Derivations](#352-derivations)).

#### 3.6.3 Reconciliation

Comparing asserted with anchored relations assigns every support or attack between two nodes one of five statuses:

| Status | Asserted | Anchored |
|---|---|---|
| **confirmed** | yes | yes |
| **implicit** | no | yes |
| **promised** | yes | no, but promised |
| **unanchored** | yes | no, not promised, and neither source nor target is a sketched argument |
| **undetermined** | yes | no, because the source or the target is a sketched argument |

A sketched argument gives and assumes nothing and has no inferences, so relations to or from it cannot be anchored; they are undetermined rather than unanchored. Several asserted relations with the same type, source and target share one status. A parser or editor MAY assert implicit relations.

```alloy
-- An asserted support or attack is anchored.
pred anchored[r: Support + Attack] {
  r in Support implies r.source -> r.target in anchoredSupports
  r in Attack  implies r.source -> r.target in anchoredAttacks
}

-- An asserted support or attack is promised.
pred promised[r: Support + Attack] {
  r in Support implies r.source -> r.target in promisedSupports
  r in Attack  implies r.source -> r.target in promisedAttacks
}

-- An asserted support or attack involves a sketched argument.
pred involvesSketchedArgument[r: Support + Attack] {
  some (r.source + r.target) & { a: Argument | no a.inferences }
}

-- Anchored supports and attacks that are not asserted.
fun implicitSupports: Node -> Node {
  anchoredSupports - { n1, n2: Node | some r: Support | r.source = n1 and r.target = n2 }
}

fun implicitAttacks: Node -> Node {
  anchoredAttacks - { n1, n2: Node | some r: Attack | r.source = n1 and r.target = n2 }
}
```

Unanchored relations are reported by the diagnostic `unanchoredRelation` (see [§5 Diagnostics](#5-diagnostics)).

### 3.7 Subdebates

#### 3.7.1 Signatures

A subdebate is a named, possibly overlapping set of nodes. Like a node, it may carry tags.

```alloy
sig Subdebate extends Entity {
  label:   one Label,  -- display name, possibly empty, not necessarily unique
  tags:    set Tag,
  members: set Node    -- arguments and statements; relations are never members
}
```

#### 3.7.2 Derivations

Nesting is not stored; it is derived from member inclusion.

```alloy
-- g is nested in h iff g's members are a proper subset of h's.
-- This is a strict partial order, so nesting cannot be cyclic.
pred nestedIn[g, h: Subdebate] {
  g.members in h.members
  g.members != h.members
}
```

#### 3.7.3 Constraints

By construction:

- Subdebate members are nodes (the type of `members`).

## 4 From Syntax to Model

This section specifies the *mapping* from concrete syntax to the model: for every syntactically well-formed document, the model it denotes. The rules are stated construct by construct. Implementations typically realize them as a transformer over the parse tree.

A document is *well-formed* if it is syntactically well-formed and the model it denotes satisfies all constraints of [§3 Argdown Model](#3-argdown-model). For example, a reconstruction whose PCS statement references produce two final conclusions is syntactically well-formed, but its argument violates `oneFinalConclusion`, so the document is ill-formed.

Some parts of a document do not contribute to the model: comments, the grouping of elements into lists, mentions (`@[T]` or `@<T>` inside inline text; unlike references, they create no nodes), PCS labels, which only serve to reference statements, the order of blocks, and whether a relation was written in its incoming or outgoing form.

### 4.1 Debate

A document denotes a model with exactly one `Debate`. The entries of the front matter are the debate's properties.

### 4.2 Nodes

**Statement identity.** Each `StatementDef` denotes a new `Statement` of its own, labelled with its title. A title defined more than once therefore denotes several statements with the same label, even if their texts are identical. These statements are asserted to be equivalent: for each definition after the first, the model contains an `Equivalent` relation whose members are that statement and the statement of the first definition. *n* definitions of a title thus yield *n* statements and *n − 1* equivalences.

```argdown
[T]: Claim 1.

[T]: Claim 2.
```

This denotes two statements labelled *T*, with texts "Claim 1." and "Claim 2.", and one `Equivalent` relation between them.

**Statement references.** A `StatementRef` with title *T* denotes the statement of the first definition of *T* in document order, wherever the reference occurs. If *T* is defined nowhere, all references to *T* denote a single statement with label *T* and no text.

**Full PCS statement references.** A `FullPcsStatementRef` `<A>@L` denotes the statement that the PCS statement with label *L* denotes in the first reconstruction of `<A>`. It creates no node.

**Argument identity.** All occurrences of an argument title denote the same node: every `ArgumentDef` and `ArgumentRef` with title *T* denotes one `Argument` with label *T*. The `ArgumentRef` in a full PCS statement reference only serves to find the statement and denotes nothing by itself. If *T* is defined more than once, the first definition in document order determines the gist, and later definitions raise a warning (see [§2.2.5 Syntactic constraints](#225-syntactic-constraints)).

**Title equality.** Two titles are the same if they consist of the same characters. Upper and lower case and whitespace count.

Statement titles and argument titles are separate namespaces, so `[T]` and `<T>` are different nodes.

**Anonymous statements.** Each `AnonStatement` denotes a new `Statement` of its own, with the empty label and its inline content as text.

**Content.** The inline content of a `StatementDef` is the statement's text; the inline content of an `ArgumentDef` is the argument's gist. A definition without inline content, such as `[T]:`, denotes a node without text or gist, and so does a title that is referenced but never defined.

**Tags and data.** The tags occurring in a statement's text or an argument's gist are the node's tags, and so are the tags after a reference to it. The `Data` on a relation-tree line, whether the root or a child, and on the line of a list item or a PCS statement are properties of the node on that line, whether it is defined or referenced there; the `Data` of an argument header are properties of the argument.

### 4.3 Dialectical and logical relations

Each binary symbol yields one relation between two elements. In a relation tree, these are the *parent*, the element on the line the relation is indented beneath (for a PCS statement, the statement; for an argument header, the argument), and the *child*, the element on the relation's own line. In a relation line `x s y`, they are the elements `x` and `y` next to the symbol `s`.

| Symbol | Model entity | Tree | Relation line `x s y` |
|---|---|---|---|
| `<+`, `+` | `Support` | child → parent | `y` → `x` |
| `+>` | `Support` | parent → child | `x` → `y` |
| `<-`, `-` | `Attack` | child → parent | `y` → `x` |
| `->` | `Attack` | parent → child | `x` → `y` |
| `><` | `Contradictory` | members: parent, child | members: `x`, `y` |
| `==` | `Equivalent` | members: parent, child | members: `x`, `y` |
| `\|` | `Exhaustive` | — | members: all elements of the line |
| `!` | `Exclusive` | — | members: all elements of the line |

An arrow *a* → *b* is a relation with source *a* and target *b*. So `[A] +> [B]` and `[B] <+ [A]` both denote a support from A to B.

Undercuts of inferences are mapped in [§4.4 Arguments and inferences](#44-arguments-and-inferences). How other uses of the undercut symbols are read is specified in [§2.2.5 Syntactic constraints](#225-syntactic-constraints).

Each occurrence of a binary symbol, and each n-ary line, yields a new relation entity, so writing the same relation twice yields two relations.

**N-ary lines.** An n-ary line yields a single relation whose members are all statements of the line. `[Rain] | [Snow] | [Dry]` yields one `Exhaustive` relation with three members, and `[Rain] ! [Snow] ! [Dry]` one `Exclusive` relation with three members. Two contrary statements are written as an exclusive line with two members: `[A] ! [B]`.

**Chains.** A binary line with *n* symbols yields *n* relations, each determined by its symbol and its two neighbours alone. `[Thesis] <- [Objection] <- [Reply]` yields two attacks: the objection attacks the thesis, and the reply attacks the objection. Nothing follows about elements that are not adjacent: `[A] -> [B] -> [C]` says nothing about how A relates to C. Likewise, `[A] == [B] == [C]` yields two `Equivalent` relations, A–B and B–C, and no relation between A and C; that A and C are equivalent is derived in the model (see `equivalence` in [§3.4 Logical layer](#34-logical-layer)), not asserted.

### 4.4 Arguments and inferences

**Argument.** A reconstruction with an argument header denotes the argument named in the header. A reconstruction without one denotes a new `Argument` of its own, with the empty label. If several reconstructions have headers with the same title, the first in document order determines the argument's inferences, and later ones raise a warning (see [§2.2.5 Syntactic constraints](#225-syntactic-constraints)). The statements and relations of a later reconstruction are still mapped as usual; only its inferences and their undercuts are not mapped.

**Statements.** Each PCS statement denotes a statement, by the rules in [§4.2 Nodes](#42-nodes). PCS labels are unique only within a reconstruction and are not part of the model.

**Inferences.** Each inference denotes a new `Inference`:

- Its *conclusion* is the statement directly after the inference.
- If the inference spec contains PCS statement references, its *premises* are the referenced statements.
- Otherwise, its premises are the statements between the previous inference (or the start of the reconstruction) and this inference, together with the conclusion of the previous inference, if any.
- It *discharges* the statements named by the discharges in the spec. Discharges have no effect on its premises: an inference with discharges but no PCS statement references has the default premises of the previous rule.
- The inference spec, if present, and the entries of its `Data` are properties of the inference.

**Undercuts.** Each undercut indented beneath an inference, or beneath the conclusion of an inference, denotes an `Undercut` whose undercutter is the statement on its line and whose inference is that inference. Its children are mapped as in a relation tree, with the statement as their parent.

The argument's `inferences` are the inferences of the reconstruction. The main conclusion is not stored: it is derived as the argument's single final conclusion (see [§3.3 Inferential layer](#33-inferential-layer)). In a reconstruction without PCS statement references, this is the last statement.

```argdown
<Two steps>

(1) A
(2) If A then B
-----
(3) B
(4) If A and B then C
-- from @1, @3 and @4 --
(5) C
```

The first inference has the default premises, (1) and (2), and concludes (3). The second inference names its premises, (1), (3) and (4), and concludes (5). Without the references, its premises would be (3) and (4). The argument's premises are (1), (2) and (4), its intermediate conclusion is (3), and its main conclusion is (5).

```argdown
<Reductio>

(1) A
(2) If A then B
-----
(3) B
(4) Not B
-- reductio ad absurdum, -@1 --
(5) Not A
```

The second inference has the default premises, (3) and (4), and discharges (1), on which (3) depends. The argument's premises are (2) and (4).

With references, an intermediate conclusion that no later inference uses leaves the argument with more than one final conclusion, which is an error (see [§3.3.3 Constraints](#333-constraints)):

```argdown
(P1) P
(P2) If P then C
-- from @P1 --
(C1) Intermediate conclusion
-- from @P2 --
(C2) C
```

Here (C1) and (C2) are both final conclusions, and the two inferences are not connected.

### 4.5 Sections

Each heading denotes a new `Subdebate`. Its label is the heading's text, the tags in the heading are its tags, and the heading's `Data` are its properties. The tags belong to the subdebate, not to its members. Its members are the nodes that occur in the blocks after the heading, up to the next heading of the same or a higher level (fewer `#`), or the end of the document. Members of subsections are therefore members of the enclosing section, and nesting is derived from member inclusion, as specified in [§3.7 Subdebates](#37-subdebates).

```argdown
# Nuclear power

[Nuclear]: We should build more nuclear power plants.

## Safety

[Waste]: Nuclear waste stays dangerous for millennia.

## Cost

<Subsidies>: Nuclear power needs permanent subsidies.

# Climate

[Nuclear]
  <+ <Climate>: Nuclear power is low-carbon.
```

This yields four subdebates:

| Subdebate | Members |
|---|---|
| Nuclear power | `[Nuclear]`, `[Waste]`, `<Subsidies>` |
| Safety | `[Waste]` |
| Cost | `<Subsidies>` |
| Climate | `[Nuclear]`, `<Climate>` |

Safety and Cost are nested in Nuclear power. Climate overlaps with Nuclear power, since the reference `[Nuclear]` denotes the same statement as its definition, but neither is nested in the other.

## 5 Diagnostics

Diagnostics are warnings and infos about well-formed models. Unlike constraints, they do not decide whether something is a model; they point to states that are allowed but possibly flawed or redundant.

Each diagnostic is an Alloy predicate. It takes an entity and holds if the check fails for it. A tool reports each such failure as a *finding*: the entity (its focus), the check, its severity and a human-readable message. Severities are given in comments.

Diagnostics are ordered like the model: by the layer whose content they check. A check may focus on an entity of another layer; for example, a check on the logical relations among an argument's premises focuses on the argument.

| Check | Severity | Flags |
|---|---|---|
| **Nodes** | | |
| `emptyArgumentLabel` | WARNING | an argument with an empty label |
| `duplicateLabel` | WARNING | a label shared with another node |
| `isolatedStatement` | INFO | a statement that occurs nowhere else |
| **Inferential layer** | | |
| `cyclicInferences` | WARNING | a cyclic premise-conclusion structure |
| `circularInference` | WARNING | a conclusion that is also a premise |
| `duplicateInference` | INFO | an inference with the same premises, discharges and conclusion as another |
| `dischargedPremise` | WARNING | a premise of an argument that one of its inferences discharges |
| `multiplePremisesWithDischarge` | INFO | an inference with a discharge and more than one premise |
| `duplicateUndercut` | INFO | an undercut with the same undercutter and inference as another |
| **Logical layer** | | |
| `duplicateLogicalRelation` | INFO | a relation with the same type and members as another |
| `equivalentAndContradictory` | WARNING | two statements that are both equivalent and contradictory |
| `redundantContradiction` | INFO | a contradiction already stated by an `exclusive` or `exhaustive` relation |
| `selfConflictingStatement` | WARNING | a statement that conflicts with itself |
| `conflictingPremises` | WARNING | two premises that conflict |
| `premiseConflictsWithConclusion` | WARNING | a premise that conflicts with the main conclusion |
| **Dialectical layer** | | |
| `argumentSelfLoop` | WARNING | a relation from an argument to itself |
| `supportAndAttack` | WARNING | an argument and a statement linked by both a support and an attack |
| `duplicateDialecticalRelation` | INFO | a relation with the same type, source and target as another |
| **Anchoring** | | |
| `unanchoredRelation` | INFO | an asserted relation that is neither anchored nor promised |
| `implicitRelation` | INFO | an anchored support or attack that is not asserted |

### 5.1 Nodes

```alloy
-- WARNING. An argument has an empty label.
pred emptyArgumentLabel[a: Argument] {
  a.label = EmptyLabel
}

-- WARNING. Another node has the same label. Empty labels are not
-- compared; for arguments they are flagged by `emptyArgumentLabel`.
pred duplicateLabel[n: Node] {
  n.label != EmptyLabel
  some m: Node - n | m.label = n.label
}

-- INFO. A statement occurs in no inference, undercut, relation or subdebate.
pred isolatedStatement[s: Statement] {
  s not in Inference.(premises + discharges + conclusion)
  s not in Undercut.undercutter
  s not in LogicalRelation.members
  s not in DialecticalRelation.(source + target)
  s not in Subdebate.members
}
```

### 5.2 Inferential layer

```alloy
-- WARNING. The argument's inferences are cyclic: following `feeds`
-- leads from some inference back to itself.
pred cyclicInferences[a: Argument] {
  some i: a.inferences | i in i.^(feeds[a])
}

-- WARNING. An inference's conclusion is also one of its premises.
pred circularInference[i: Inference] {
  i.conclusion in i.premises
}

-- INFO. Another inference has the same premises, discharges and conclusion.
pred duplicateInference[i: Inference] {
  some j: Inference - i {
    j.premises   = i.premises
    j.discharges = i.discharges
    j.conclusion = i.conclusion
  }
}

-- WARNING. An inference of the argument discharges one of the argument's
-- premises: the main conclusion still depends on it in another way.
pred dischargedPremise[a: Argument] {
  some premisesOf[a] & a.inferences.discharges
}

-- INFO. The inference discharges an assumption and has several premises.
-- Not all of them need to depend on the assumption.
pred multiplePremisesWithDischarge[i: Inference] {
  some i.discharges and not one i.premises
}

-- INFO. Another undercut has the same undercutter and inference.
pred duplicateUndercut[u: Undercut] {
  some x: Undercut - u {
    x.undercutter = u.undercutter
    x.inference   = u.inference
  }
}
```

### 5.3 Logical layer

```alloy
-- INFO. Another logical relation has the same type and the same members.
pred duplicateLogicalRelation[l: LogicalRelation] {
  some x: LogicalRelation - l {
    sameLogicalType[l, x]
    x.members = l.members
  }
}

-- WARNING. Two statements are both equivalent and contradictory, which
-- no assignment of truth values satisfies.
pred equivalentAndContradictory[e: Equivalent] {
  some c: Contradictory | c.members = e.members
}

-- INFO. Two contradictory statements are exactly the members of an
-- exclusive or exhaustive relation, which is redundant.
pred redundantContradiction[c: Contradictory] {
  some l: Exclusive + Exhaustive | l.members = c.members
}

-- WARNING. A statement conflicts with itself, so it can never be true.
-- This covers, for example, two equivalent statements that are members
-- of the same exclusive relation.
pred selfConflictingStatement[s: Statement] {
  s -> s in conflicts
}

-- WARNING. Two premises of the argument conflict.
pred conflictingPremises[a: Argument] {
  some disj p1, p2: premisesOf[a] | p1 -> p2 in conflicts
}

-- WARNING. A premise of the argument conflicts with its main conclusion.
pred premiseConflictsWithConclusion[a: Argument] {
  some p: premisesOf[a], c: finalConclusionsOf[a] | p -> c in conflicts
}
```

### 5.4 Dialectical layer

An argument MAY both support and attack another argument; this is not flagged.

```alloy
-- WARNING. A dialectical relation connects an argument to itself.
pred argumentSelfLoop[r: DialecticalRelation] {
  r.source = r.target
  r.source in Argument
}

-- WARNING. An argument and a statement are connected, with the same
-- source and target, by both a support and an attack.
pred supportAndAttack[r: Support] {
  some (r.source + r.target) & Argument
  some (r.source + r.target) & Statement
  some x: Attack | x.source = r.source and x.target = r.target
}

-- INFO. Another dialectical relation has the same type, source and target.
pred duplicateDialecticalRelation[r: DialecticalRelation] {
  some x: DialecticalRelation - r {
    sameDialecticalType[r, x]
    x.source = r.source
    x.target = r.target
  }
}
```

### 5.5 Anchoring

```alloy
-- INFO. An asserted support or attack is neither anchored nor promised,
-- although neither its source nor its target is a sketched argument.
pred unanchoredRelation[r: Support + Attack] {
  not anchored[r]
  not promised[r]
  not involvesSketchedArgument[r]
}

-- INFO. A support or attack from this node is anchored but not asserted.
-- Implicit relations are not entities, so the finding focuses on their
-- source; its message names the targets.
pred implicitRelation[n: Node] {
  some n.(implicitSupports + implicitAttacks)
}
```

## Appendix A: Compatibility with Argdown 2.x

This appendix is non-normative. It lists where RFC 0001 departs from Argdown 2.x, which has no specification of its own: it is defined by its implementation, `@argdown/core`. Where this appendix and the rules above disagree, the rules govern.

The principle is: **every document that 2.x accepts is read the same way, unless this appendix lists the deviation.**

Most of Argdown carries over unchanged: definitions and references, relation trees, premise-conclusion structures, headings, front matter, lists, tags, mentions, links and data.

### A.1 What 2.x rejects and RFC 0001 accepts

RFC 0001 adds syntax that is a parse error in 2.x, so no 2.x document changes meaning through it:

- relation lists (`[A] -> [B]`, chains), the symbol `==` before a reference (`== [B]`), and the n-ary relations `|` and `!`;
- full PCS statement references, such as `<A>@1`;
- reconstructions whose PCS labels contain letters, such as `(P1)`;
- square and angle brackets as plain text in inline content (`The [box] is plain text.`);
- relation symbols without a following space at the start of a continuation line that is not indented (`+5% this year`), which are now text;
- an argument header directly followed by a PCS statement, without a blank line;
- braces as plain text within a line (`The set {a, b} is finite.`).

Several reconstructions of the same argument are an error in 2.x and a warning here.

### A.2 What 2.x accepts and RFC 0001 rejects

**Undercuts of statements.** 2.x accepts an undercut beneath any statement. Beneath a statement outside a reconstruction, and beneath a premise before the first inference, it undercuts the statement. Beneath a later premise, it undercuts the inference *before* that premise, which is rarely what the author meant. RFC 0001 makes both an error: an undercut targets an inference (see [§2.2.5 Syntactic constraints](#225-syntactic-constraints)). Beneath an inference or its conclusion, both versions read an undercut as targeting that inference.

**Duplicate PCS labels.** 2.x ignores the numbers of PCS statements, so two statements in a reconstruction may both be `(1)`. In RFC 0001, labels can be referenced, as in `@1` or `<A>@1`, and have to be unique.

**Empty elements.** 2.x accepts a PCS statement, a relation or a list item without content, such as `(1)` or `-` on a line of its own. RFC 0001 requires an element.

**Data that are not a mapping.** 2.x accepts any YAML in a data block, for example a list. RFC 0001 requires a mapping.

**Paragraphs that begin with a label.** In 2.x, `(P1)` is no label, so a paragraph such as `(P1) See below.` is an anonymous statement. RFC 0001 takes it for an incomplete reconstruction. `\(P1)` keeps it text. The same goes for such a label directly after an argument header, as in `<A>: gist` followed by `(P1) See below.`

### A.3 Same source, different reading

| Source | Argdown 2.x | RFC 0001 |
|---|---|---|
| `//` directly after a non-space, as in `https://example.org` | starts a comment, so the rest of the line is lost | plain text |
| a `//` comment that ends the document, without a line break after it | text | a comment |
| `@include(file)` | replaced anywhere, by the file's text as is | replaced only on a line of its own; the included file's front matter is dropped |
| `.~.`, `:v:` and other shortcodes | replaced by a symbol (`¬`, `∨`) in the model | plain text in the model; a renderer may replace them |
| an undercut whose target is an argument, as in `<B> _> <A>` | undercuts the argument or, if it is reconstructed, its last inference | legacy syntax, reported as an info: an attack on the argument |
| an argument that undercuts an inference, as in `<_ <B>` beneath it | an undercut from the argument | legacy syntax, reported as an info: an attack on the argument of the reconstruction, and an undercut of the inference by the main conclusion of `<B>`, if `<B>` is reconstructed |
| inference text, as in `-- Modus ponens, Modus tollens --` | a comma-separated list of rule names, with inline markup | one plain-text spec; `@` and a label, such as `@1` or `@P1`, refers to the statement with that label, and `-@1` discharges it; both are an error if there is no such statement before the inference |
| `--- text ---`, with more than two opening dashes | the additional dashes belong to the text | the dashes are not part of the spec |
| a continuation line that begins with `== ` | text | an equivalence, or an error |
| `=== title: x ===` on a single line | front matter | an anonymous statement |
| a definition whose title runs over a line break | text | a definition |
| `[-x]`, `<-x>` | text | a reference |
| `#a[b`, `#a\b`, `#a]`, `#a^`, `` #a` `` | the tag includes these characters | the tag ends before them |
| `*text*`, `_text_` and other emphasis | removed from the node's text | kept in the text; a renderer may display it |

### A.4 Model

The 2.x model groups statements into *equivalence classes* by title and adjusts relations while building the map. RFC 0001 stores what the document asserts and derives the rest.

- **Repeated definitions.** In 2.x, all definitions of `[T]` belong to one equivalence class: the map shows one node, the *last* definition supplies its text (unless one is marked `isCanonical`), and data and tags of all occurrences are merged. In RFC 0001, each definition is a statement of its own, linked to the first by an `equivalent` relation; references denote the *first* definition, each statement keeps its own data and tags, and `duplicateLabel` warns about the shared label.
- **Repeated argument definitions.** In 2.x the last gist is shown; in RFC 0001 the first gist counts, and later ones raise a warning.
- **Relations of reconstructed arguments.** 2.x moves the outgoing relations of a reconstructed argument to its main conclusion, and an undercut of the argument to its last inference. RFC 0001 keeps the argument as the source, and reads the undercut as an attack on the argument (see [§A.3 Same source, different reading](#a3-same-source-different-reading)).
- **Undercuts.** In 2.x, an undercut is a relation like support and attack, and its source may be an argument. In RFC 0001, it belongs to the inferential layer and links a statement to an inference.
- **Repeated relations.** 2.x merges relations with the same type, source and target. In RFC 0001, each occurrence is a relation of its own, and `duplicateDialecticalRelation` and `duplicateLogicalRelation` report them.
- **Derived relations.** The 2.x map draws a support between two arguments when the conclusion of one is a premise of the other, and moves a statement's relations onto the arguments that contain it, if the statement is not drawn itself. In RFC 0001, the first are *implicit relations* (see [§3.6 Anchoring](#36-anchoring)), and the second are *inherited relations* (see [§3.5 Dialectical layer](#35-dialectical-layer)). Both are derived, not asserted, and a tool may draw them. 2.x also moves a statement's undercuts onto the arguments that conclude it; in RFC 0001, these arguments implicitly attack the argument whose inference is undercut.
- **Strict mode.** The 2.x `strict` mode reads a support between statements as entailment and an attack as contrariety. RFC 0001 has no such mode: contrariety is written `[A] ! [B]`, and a support between statements remains a support.
- **Sections.** In 2.x, each node belongs to exactly one section, by default the one of its first definition. In RFC 0001, a subdebate contains every node that occurs under its heading, so subdebates may overlap.
- **Untitled nodes.** 2.x gives them generated titles such as "Untitled 1". RFC 0001 gives them the empty label; an untitled argument raises `emptyArgumentLabel`.
- **Special data keys.** 2.x interprets `isCanonical`, `isInGroup`, `isGroup` and `isClosed`. In RFC 0001, data are opaque properties; tools may interpret these keys as before.

## Appendix B: Checking the specification

This appendix is non-normative. Its Alloy commands do not add to the specification; they test it.

### B.1 Running the Alloy module

To check the module, extract the Alloy blocks into a single file from the repository root:

```sh
awk '/^```alloy$/ { f = 1; next } /^```$/ { f = 0 } f' \
  rfcs/0001-argdown-language-definition.md > argdown.als
```

Open `argdown.als` in the [Alloy Analyzer](https://alloytools.org) 6 and choose *Execute → Execute All*, or run all commands from the command line:

```sh
alloy exec -s glucose argdown.als
```

`alloy` is the command-line launcher of the Analyzer, as installed for example by Homebrew (`brew install alloy-analyzer`); without it, run `java -jar org.alloytools.alloy.dist.jar` instead. `-s glucose` selects the native Glucose SAT solver, which is much faster here than the default, SAT4J.

The expected outcome is: every `check` finds no counterexample, and every `run` finds an instance.

### B.2 Exploring the model

Commands ask the Alloy Analyzer for example models, or for counterexamples to a claim, within a bounded scope. Since all entities extend `Entity`, a scope for `Entity` bounds the number of entities altogether; it is given separately from the scope for values.

```alloy
-- A reconstructed argument whose premise-conclusion structure has an
-- intermediate conclusion.
run multiStepExample {
  some a: Argument | some intermediateConclusionsOf[a]
} for 4 but 10 Entity

-- A well-formed model with a cyclic argument (a warning, see Diagnostics).
run cyclicExample {
  some a: Argument | cyclicInferences[a]
} for 4 but 10 Entity

-- An argument discharges an assumption, which is not one of its premises.
run dischargeExample {
  some a: Argument | not cyclicInferences[a] and some premisesOf[a]
    and some a.inferences.discharges - premisesOf[a]
} for 4 but 10 Entity

-- If nothing is discharged, the premises of an acyclic argument are the
-- statements that none of its inferences concludes. Expect no
-- counterexample.
check premisesWithoutDischarge {
  all a: Argument |
    no a.inferences.discharges and not cyclicInferences[a] implies
      premisesOf[a] = statementsOf[a] - a.inferences.conclusion
} for 4 but 9 Entity

-- No argument discharges a conclusion of its own inferences. Expect no
-- counterexample.
check conclusionsAreNotDischarged {
  all a: Argument | no a.inferences.discharges & a.inferences.conclusion
} for 4 but 10 Entity

-- Subdebate nesting is acyclic. Expect no counterexample.
check nestingIsAcyclic {
  no g, h: Subdebate | nestedIn[g, h] and nestedIn[h, g]
} for 6 but 24 Entity, 0 Inference

-- An argument attacks another argument, and the attack is anchored.
run anchoredArgumentAttack {
  some r: Attack | r.source + r.target in Argument and anchored[r]
} for 5 but 12 Entity

-- An argument attacks another argument, and the attack is anchored in an
-- undercut, but in no logical fact.
run undercutAnchoredAttack {
  some r: Attack | r.source + r.target in Argument and anchored[r]
    and no attackAnchoredIn[r.source, r.target]
} for 5 but 12 Entity

-- An attack from the undercutter of an inference to an argument that
-- contains the inference is anchored. Expect no counterexample.
check undercutsYieldAttacks {
  all u: Undercut, a: Argument | u.inference in a.inferences
    implies u.undercutter -> a in anchoredAttacks
} for 5 but 10 Entity

-- An implicit support between two arguments.
run implicitArgumentSupport {
  some implicitSupports & Argument -> Argument
} for 5 but 10 Entity

-- An argument inherits an attack from its main conclusion, and another
-- argument inherits a support of one of its premises.
run inheritedRelations {
  some inheritedAttacks & Argument -> Statement
  some inheritedSupports & Statement -> Argument
} for 5 but 12 Entity

-- Inheritance never relates a node to itself, and a sketched argument
-- inherits only what is asserted of itself. Expect no counterexample.
check inheritedFromAssertions {
  no (inheritedSupports + inheritedAttacks) & iden
  all a: Argument, n: Node | no a.inferences and a -> n in inheritedSupports
    implies some r: Support | r.source = a and r.target in n + n.assumes.equivalence
} for 5 but 10 Entity

-- A promised relation is anchored if all relations between statements are.
-- Expect no counterexample.
check promisesAreKept {
  statementSupports in anchoredSupports implies promisedSupports in anchoredSupports
  statementAttacks in anchoredAttacks implies promisedAttacks in anchoredAttacks
} for 4 but 10 Entity
```

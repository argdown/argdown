# Argdown RFCs

This folder holds Requests for Comments (RFCs): design documents for substantial changes to Argdown, such as specifications, data models or new language features.

## Process

1. Create a branch `rfc/NNNN-short-title` and add `rfcs/<part>/NNNN-short-title.md`. `<part>` is `1-syntax`, `2-core-semantics` or `3-extensions`. `NNNN` is the next free four-digit number across all folders. Numbers never change: an RFC that moves to another part keeps its number.
2. Open a pull request. Discussion happens on the PR.
3. The status in the RFC header moves through `Draft` → `Under review` → `Accepted` | `Rejected` | `Withdrawn`. An accepted RFC can later become `Superseded` by another RFC.

## Template

Each RFC starts with a header table (number, title, status, authors, created, related RFCs) and usually has these sections:

- **Summary**: one paragraph.
- **Motivation**: why the change is needed.
- **Design**: the proposal itself. Normative parts use the key words MUST, MUST NOT, SHOULD and MAY as defined in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).
- **Alternatives considered**: the options that were rejected, and why.
- **Unresolved questions**: what still has to be decided.

## Index

Argdown 3.0 has three parts, in this order: syntax, core semantics, semantic extensions. [RFC 0000](0000-overview.md) gives the overview.

### Syntax

| RFC                             | Title  | Status |
| ------------------------------- | ------ | ------ |
| [0001](1-syntax/0001-syntax.md) | Syntax | Draft  |

### Core semantics

| RFC                                              | Title           | Status |
| ------------------------------------------------ | --------------- | ------ |
| [0002](2-core-semantics/0002-datamodel.md)       | Data Model      | Draft  |
| [0003](2-core-semantics/0003-core-validation.md) | Core Validation | Draft  |
| [0004](2-core-semantics/0004-elaboration.md)     | Elaboration     | Draft  |

### Semantic extensions

| RFC                                                | Title                 | Status |
| -------------------------------------------------- | --------------------- | ------ |
| [0005](3-extensions/0005-dialectical-grounding.md) | Dialectical Grounding | Draft  |
| [0006](3-extensions/0006-classical-semantics.md)   | Classical Semantics   | Draft  |

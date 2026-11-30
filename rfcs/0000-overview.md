# RFC 0000: Version 3.0 Overview

|             |                      |
| ----------- | -------------------- |
| **RFC**     | 0000                 |
| **Title**   | Version 3.0 Overview |
| **Status**  | Draft                |
| **Authors** | Lucas Wiese          |
| **Created** | 2026-11-30           |
| **Related** | 0001–0006            |

## 1. Summary

```mermaid
flowchart LR
    subgraph SYN["1 · Syntax (./1-syntax/)"]
        S["How a debate is written<br/><small>(lexer, parser)</small>"]
    end

    subgraph CORE["2 · Core semantics (./2-core-semantics/)"]
        DM["Data model"]
        CV["Core validation<br/>when it is well-formed"]
        DM --> CV
    end

    subgraph EXT["3 · Semantic extensions (./3-extensions/)"]
        E["Interpretations<br/>e.g. grounding,<br/>classical semantics"]
    end

    S -- "<small>(elaboration)</small>" --> DM
    CV --> E
```

## 2. Syntax

_Source: RFC 0006 (old numbering, branch `rfc/0006-argdown-syntax`)._

## 3. Core semantics

**Definition 1 (Core semantics, semantic extension).** The **core semantics** determines what a debate *is*: which entities it consists of (data model) and when it is well-formed (core validation). A **semantic extension** interprets a well-formed debate and determines what *follows* from it, for example which dialectical relations are grounded (RFC 0005) or whether the debate is consistent (RFC 0006).

_Note: in compiler terms, the core semantics corresponds to abstract syntax and static semantics, i.e. the well-formedness checks of semantic analysis on the abstract syntax tree (Platzer, [Lecture Notes on Program Semantics and Analysis](https://symbolaris.com/course/Compilers/12-semantics.pdf), Compiler Design, KIT 2025, §2)._

### 3.1 Data model

_Source: RFC 0001 (old numbering, branch `rfc/0006-argdown-syntax`)._

### 3.2 Core validation

_Source: RFC 0002 (old numbering, branch `rfc/0006-argdown-syntax`)._

### 3.3 Elaboration

_Source: RFC 0007 §5 (old numbering, branch `rfc/0006-argdown-syntax`)._

## 4. Semantic extensions

_Source: RFC 0003, RFC 0004 (old numbering, branch `rfc/0006-argdown-syntax`)._

## 5. Implementation note

_Source: RFC 0007 (old numbering, branch `rfc/0006-argdown-syntax`)._

```mermaid
flowchart LR
    SRC[".argdown source"]

    subgraph SYN["1 · Syntax"]
        LEX["Lexer<br/>→ tokens"]
        PAR["Parser<br/>→ AST"]
        LEX --> PAR
    end

    ELAB["Elaboration<br/>AST ⇝ model<br/>RFC 0004"]

    subgraph CORE["2 · Core semantics"]
        MOD["Data model<br/>RFC 0002"]
        VAL["Core validation<br/>(static semantics)<br/>RFC 0003"]
        MOD --> VAL
    end

    subgraph EXT["3 · Semantic extensions"]
        X["Optional modules<br/>e.g. verification<br/>RFC 0005, 0006"]
    end

    SRC --> LEX
    PAR --> ELAB --> MOD
    VAL --> X

    subgraph BASE["Specification languages"]
        G["Grammar"]
        LM["LinkML"]
        GT["Graph theory"]
        FL["Formal logic"]
    end

    PAR -.- G
    MOD -.- LM
    VAL -.- GT
    X -.- FL
```

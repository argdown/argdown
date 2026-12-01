# RFC 0001: Argdown Language Definition

| | |
|---|---|
| **RFC** | 0001 |
| **Title** | Argdown Language Definition |
| **Status** | Draft |
| **Authors** | Gregor Betz |
| **Created** | 2026-12-01 |
| **Related** | RFC 0002 (data model), RFC 0003 (validation), RFC 0004 (dialectical grounding), RFC 0005 (classical semantics), RFC 0007 (syntax), RFC 0008 (parser architecture); planned: RFC 0006 (RDF/SHACL encoding) |

## Summary

## Argdown Syntax

## Argdown Model

The Argdown model is the abstract data model of Argdown, together with its well-formedness constraints, written as an [Alloy](https://alloytools.org) specification. All Alloy blocks in this document, read in order, form a single Alloy module.

The model is presented layer by layer. Each section has the same three parts:

| Part | Alloy construct | Content |
|---|---|---|
| **Signatures** | `sig` and its fields | entities and their properties |
| **Derivations** | `fun`, `pred` | derived structure and helpers; computed, never stored |
| **Constraints** | `fact` | well-formedness (errors): every Alloy instance is a well-formed model |

The model stores only what has been asserted, never what follows from it. Everything that can be computed from asserted content, such as the roles of statements within an argument, the nesting of subdebates, or whether a dialectical relation is grounded, is a derivation.

Constraints that already follow from the signatures are listed at the start of each Constraints part. Warnings and infos about well-formed models are specified separately, in [Diagnostics](#diagnostics).

Strings are opaque here. Labels, texts, gists and tags are atoms, and only whether they are present matters. The one exception is the empty label, which is a distinguished atom. Entities may also carry arbitrary further properties (metadata). These are left out here, because no constraint or diagnostic depends on them.

### Preliminaries

#### Signatures

A model holds exactly one debate. Since an Alloy instance is one model, the debate needs no fields: everything in the instance belongs to it. A collection of several debates is a collection of several models.

```alloy
-- The single top-level container. Document-level metadata, such as
-- title, authors and date, are properties of the debate.
one sig Debate {}

-- Opaque values: display names, inline-Markdown strings and tags.
sig Label, Markdown, Tag {}

-- The empty string, as a label.
one sig EmptyLabel extends Label {}
```

#### Derivations

None.

#### Constraints

By construction:

- The model holds exactly one debate (`one sig Debate`).

### Nodes

#### Signatures

Nodes are statements and arguments. Identity is separate from labels: in Alloy, identity is atom identity, so every entity has its own identifier, while labels are display names that need not be unique. Every node has exactly one label, which may be empty.

```alloy
-- A node is a statement or an argument. Every node has a label,
-- possibly empty, and may carry tags.
abstract sig Node {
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

#### Derivations

None.

#### Constraints

By construction:

- No entity is both a statement and an argument, or a node and a relation: signatures that extend different parents, or none, are disjoint.
- Every entity has a unique identifier: its atom.

```alloy
-- A statement has a non-empty label, a text, or both.
fact statementHasContent {
  all s: Statement | s.label != EmptyLabel or some s.text
}
```

### Inferential layer

#### Signatures

An inference is a directed hyperedge from a non-empty set of premises to one conclusion. Inferences are entities, so duplicates, inferences shared between arguments, and inferences that no argument references are all allowed.

```alloy
sig Inference {
  premises:   some Statement,  -- non-empty set of statements
  conclusion: one Statement    -- exactly one statement
}
```

#### Derivations

The roles of statements within an argument are derived from the argument's inferences *I(a)* alone.

```alloy
-- All statements that occur in an argument's inferences I(a).
fun statementsOf[a: Argument]: set Statement {
  a.inferences.premises + a.inferences.conclusion
}

-- Premises: statements in I(a) that no inference in I(a) concludes.
fun premisesOf[a: Argument]: set Statement {
  statementsOf[a] - a.inferences.conclusion
}

-- Final conclusions: statements in I(a) that no inference in I(a) uses as a premise.
fun finalConclusionsOf[a: Argument]: set Statement {
  statementsOf[a] - a.inferences.premises
}

-- Intermediate conclusions: everything else.
fun intermediateConclusionsOf[a: Argument]: set Statement {
  statementsOf[a] - premisesOf[a] - finalConclusionsOf[a]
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

#### Constraints

By construction:

- Every inference has a non-empty set of premises and exactly one conclusion (the multiplicities `some` and `one`).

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

### Logical layer

#### Signatures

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
abstract sig LogicalRelation {
  members: set Statement
}

sig Equivalent    extends LogicalRelation {}  -- A ↔ B
sig Contradictory extends LogicalRelation {}  -- A ↔ ¬B
sig Exclusive     extends LogicalRelation {}  -- at most one member is true
sig Exhaustive    extends LogicalRelation {}  -- at least one member is true
```

#### Derivations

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

#### Constraints

By construction:

- The members of a logical relation are distinct statements, so no logical relation connects a statement to itself (`members` is a set).

```alloy
-- Logical relations have the required number of members.
fact logicalArity {
  all l: Equivalent + Contradictory | #l.members = 2
  all l: Exclusive + Exhaustive     | #l.members >= 2
}
```

### Dialectical layer

#### Signatures

A dialectical relation is a directed edge between nodes. Again, the `type` is the subsignature.

```alloy
abstract sig DialecticalRelation {
  source: one Node,
  target: one Node
}

sig Support  extends DialecticalRelation {}
sig Attack   extends DialecticalRelation {}
sig Undercut extends DialecticalRelation {}  -- targets an argument as a whole
```

#### Derivations

```alloy
-- Two dialectical relations have the same type.
pred sameDialecticalType[r1, r2: DialecticalRelation] {
  (r1 + r2) in Support or (r1 + r2) in Attack or (r1 + r2) in Undercut
}
```

#### Constraints

```alloy
-- Undercuts target arguments. Supports and attacks may target any node.
fact undercutTargetsArgument {
  Undercut.target in Argument
}

-- No dialectical relation connects a statement to itself.
fact noStatementSelfLoop {
  all r: DialecticalRelation | r.source in Statement implies r.source != r.target
}
```

### Grounding

Grounding connects the three layers. The dialectical layer is asserted independently of the inferential and logical layers: a support or attack is a primitive, not a consequence of anything else in the model. Dialectical grounding asks whether the rest of the model backs it up. A support or attack is *grounded* if the logical relations declared in the model justify it.

Grounding is derived, never stored. It covers supports and attacks; undercuts are not grounded.

Grounding lifts the equivalence and conflict of statements, derived in the logical layer, to nodes: a source supports (attacks) a target if what the source gives is equivalent to (conflicts with) something the target assumes.

Grounding adds no entities and no constraints; it consists of derivations only.

#### Grounded relations

Each node *gives* and *assumes* statements:

| Node | gives | assumes |
|---|---|---|
| statement *s* | *s* itself | *s* itself |
| reconstructed argument *a* | its main conclusion | its premises |
| sketched argument *a* | nothing | nothing |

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

A *witness* for a support from *n1* to *n2* is a pair of statements *c*, *p* such that *n1* gives *c*, *n2* assumes *p*, and *c* is equivalent to *p*. A witness for an attack is defined in the same way, with *c* conflicting with *p*.

```alloy
-- The witnesses of a support from n1 to n2: c -> p such that n1 gives c,
-- n2 assumes p, and c is equivalent to p.
fun supportWitnesses[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & equivalence
}

-- The witnesses of an attack from n1 to n2: c -> p such that n1 gives c,
-- n2 assumes p, and c conflicts with p.
fun attackWitnesses[n1, n2: Node]: Statement -> Statement {
  (n1.gives -> n2.assumes) & conflicts
}
```

A support or attack between two distinct nodes is grounded if it has a witness. A node never grounds a relation to itself.

```alloy
-- n1 -> n2 is in groundedSupports iff a support from n1 to n2 is grounded.
fun groundedSupports: Node -> Node {
  { n1, n2: Node | n1 != n2 and some supportWitnesses[n1, n2] }
}

-- n1 -> n2 is in groundedAttacks iff an attack from n1 to n2 is grounded.
fun groundedAttacks: Node -> Node {
  { n1, n2: Node | n1 != n2 and some attackWitnesses[n1, n2] }
}
```

So an attack on an argument is grounded only through the argument's premises. A rebuttal of an argument's main conclusion is grounded as an attack on that statement.

#### Reconciliation

Comparing asserted with grounded relations assigns every support or attack between two nodes one of four statuses:

| Status | Asserted | Grounded |
|---|---|---|
| **confirmed** | yes | yes |
| **implicit** | no | yes |
| **ungrounded** | yes | no, and neither source nor target is a sketched argument |
| **undetermined** | yes | no, because the source or the target is a sketched argument |

A sketched argument gives and assumes nothing, so relations to or from it cannot be grounded; they are undetermined rather than ungrounded. Several asserted relations with the same type, source and target share one status. A parser or editor MAY assert implicit relations.

```alloy
-- An asserted support or attack is grounded.
pred grounded[r: Support + Attack] {
  r in Support implies r.source -> r.target in groundedSupports
  r in Attack  implies r.source -> r.target in groundedAttacks
}

-- An asserted support or attack involves a sketched argument.
pred involvesSketchedArgument[r: Support + Attack] {
  some (r.source + r.target) & { a: Argument | no a.inferences }
}

-- Grounded supports and attacks that are not asserted.
fun implicitSupports: Node -> Node {
  groundedSupports - { n1, n2: Node | some r: Support | r.source = n1 and r.target = n2 }
}

fun implicitAttacks: Node -> Node {
  groundedAttacks - { n1, n2: Node | some r: Attack | r.source = n1 and r.target = n2 }
}
```

Ungrounded relations are reported by the diagnostic `ungroundedRelation` (see [Diagnostics](#diagnostics)).

### Subdebates

#### Signatures

A subdebate is a named, possibly overlapping set of nodes.

```alloy
sig Subdebate {
  label:   one Label,  -- display name, possibly empty, not necessarily unique
  members: set Node    -- arguments and statements; relations are never members
}
```

#### Derivations

Nesting is not stored; it is derived from member inclusion.

```alloy
-- g is nested in h iff g's members are a proper subset of h's.
-- This is a strict partial order, so nesting cannot be cyclic.
pred nestedIn[g, h: Subdebate] {
  g.members in h.members
  g.members != h.members
}
```

#### Constraints

By construction:

- Subdebate members are nodes (the type of `members`).

### Exploring the model

Commands ask the Alloy Analyzer for example models, or for counterexamples to a claim, within a bounded scope.

```alloy
-- A reconstructed argument whose premise-conclusion structure has an
-- intermediate conclusion.
run multiStepExample {
  some a: Argument | some intermediateConclusionsOf[a]
} for 4

-- A well-formed model with a cyclic argument (a warning, see Diagnostics).
run cyclicExample {
  some a: Argument | cyclicInferences[a]
} for 4

-- Subdebate nesting is acyclic. Expect no counterexample.
check nestingIsAcyclic {
  no g, h: Subdebate | nestedIn[g, h] and nestedIn[h, g]
} for 6

-- An argument attacks another argument, and the attack is grounded.
run groundedArgumentAttack {
  some r: Attack | r.source + r.target in Argument and grounded[r]
} for 5

-- An implicit support between two arguments.
run implicitArgumentSupport {
  some implicitSupports & Argument -> Argument
} for 5
```

## Diagnostics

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
| `duplicateInference` | INFO | an inference with the same premises and conclusion as another |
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
| **Grounding** | | |
| `ungroundedRelation` | INFO | an asserted relation that is not grounded |
| `implicitRelation` | INFO | a grounded support or attack that is not asserted |

### Nodes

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

-- INFO. A statement occurs in no inference, relation or subdebate.
pred isolatedStatement[s: Statement] {
  s not in Inference.(premises + conclusion)
  s not in LogicalRelation.members
  s not in DialecticalRelation.(source + target)
  s not in Subdebate.members
}
```

### Inferential layer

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

-- INFO. Another inference has the same premises and the same conclusion.
pred duplicateInference[i: Inference] {
  some j: Inference - i {
    j.premises   = i.premises
    j.conclusion = i.conclusion
  }
}
```

### Logical layer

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

### Dialectical layer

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

### Grounding

```alloy
-- INFO. An asserted support or attack is not grounded, although neither
-- its source nor its target is a sketched argument.
pred ungroundedRelation[r: Support + Attack] {
  not grounded[r]
  not involvesSketchedArgument[r]
}

-- INFO. A support or attack from this node is grounded but not asserted.
-- Implicit relations are not entities, so the finding focuses on their
-- source; its message names the targets.
pred implicitRelation[n: Node] {
  some n.(implicitSupports + implicitAttacks)
}
```

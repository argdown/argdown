# Argdown Extension: Classical Semantics

| | |
|---|---|
| **RFC** | (unassigned) |
| **Title** | Argdown Extension: Classical Semantics |
| **Status** | Draft |
| **Authors** | Gregor Betz |
| **Created** | 2026-12-01 |
| **Related** | RFC 0001 (Argdown language definition) |

> [!IMPORTANT]
> This document is an optional extension, not part of the definition of Argdown. RFC 0001 deliberately leaves the semantics open, nothing in it depends on this document, and other semantics, such as a defeasible or paraconsistent one, could extend it in the same way.

The Argdown model (RFC 0001) gives logical relations an intended reading, but no semantics: nothing in it says which truth values, if any, statements can have, nor which combinations of them a model allows. Classical semantics supplies one. Every statement is read as a propositional atom that is either true or false, and every logical relation and every inference as a constraint on these truth values. On that basis, this document defines when a debate is consistent, which statements entail or exclude each other, and a stronger, classical form of anchoring. It also adds *positions*: the statements a proponent accepts and rejects, and whether they cohere with the debate.

Inferences are read **deductively**: an inference says that its conclusion is true whenever all its premises are. An inference that discharges assumptions is read as if each of its premises were conditional on the discharged assumptions it depends on. Classical semantics thus assumes that every inference in the model is valid, even if it is undercut.

Positions are entities and are stored with the model. Everything else defined here is, like anchoring, derived and never stored. The Alloy blocks of this document extend the Alloy module of RFC 0001 and use its names; [Appendix A: Checking the specification](#appendix-a-checking-the-specification) explains how to run them together and holds the commands that test them.

## 1 Valuations

A *valuation* assigns a truth value to every statement. Valuations are not entities: they do not extend `Entity`, carry no metadata and are never stored. They serve only to state the semantics. A valuation is identified with the statements it makes true, so no two valuations make the same statements true. An instance of the extended Alloy module is therefore a model together with some valuations; only its entities belong to the model. The same holds for the theories below.

```alloy
-- A valuation makes some statements true and all others false.
sig Valuation {
  trueStatements: set Statement
}

-- A valuation is identified with the statements it makes true.
fact valuationsAreDistinct {
  all disj v, w: Valuation | v.trueStatements != w.trueStatements
}
```

A valuation *satisfies* a logical relation if it gives the relation's members the truth values its type allows:

| Type | Satisfied iff | Formula |
|---|---|---|
| `equivalent` | both members are true, or both are false | *s1* ↔ *s2* |
| `contradictory` | exactly one member is true | *s1* ↔ ¬*s2* |
| `exclusive` | at most one member is true | ¬(*si* ∧ *sj*) for all *i* < *j* |
| `exhaustive` | at least one member is true | *s1* ∨ … ∨ *sn* |

It satisfies an inference that discharges nothing if it makes the conclusion true or some premise false: (∧ premises) → conclusion.

If an inference discharges assumptions, each premise that depends on some of them is replaced by a conditional: instead of *u*, the inference requires that *u* is true if these assumptions are. What a premise depends on is determined within an argument (RFC 0001, §3.3.2), so an inference is read relative to an argument that contains it. An inference of an argument *a* with the premises *U*, the discharged assumptions *D* and the conclusion *c* yields the constraint

> ⋀ { ⋀(*D* ∩ *Dep*(*u*)) → *u* : *u* ∈ *U* } → *c*

where *Dep*(*u*) is the set of statements that *u* depends on in *a*. If *D* ∩ *Dep*(*u*) is empty, the premise is just *u*, so without discharges this is the constraint above.

```argdown
<Conditional proof>

(1) A
(2) If A then B
(3) If B then C
-----
(4) C
-- conditional proof, -@1 --
(5) If A then C

<Reductio>

(1) A
(2) If A then B
-----
(3) B
(4) Not B
-- reductio ad absurdum, -@1 --
(5) Not A
```

| Argument | First inference | Second inference |
|---|---|---|
| `<Conditional proof>` | ((1) ∧ (2) ∧ (3)) → (4) | ((1) → (4)) → (5) |
| `<Reductio>` | ((1) ∧ (2)) → (3) | (((1) → (3)) ∧ (4)) → (5) |

In `<Reductio>`, (4) does not depend on the assumption (1), so it is not made conditional on it. The conditionals are material and occur only in the constraints; they are not statements of the model.

```alloy
-- v satisfies a logical relation.
pred satisfiesRelation[v: Valuation, l: LogicalRelation] {
  l in Equivalent    implies (l.members in v.trueStatements
                              or no (l.members & v.trueStatements))
  l in Contradictory implies one  (l.members & v.trueStatements)
  l in Exclusive     implies lone (l.members & v.trueStatements)
  l in Exhaustive    implies some (l.members & v.trueStatements)
}

-- v satisfies inference i of argument a: if every premise is true, given
-- the discharged assumptions it depends on, so is the conclusion.
pred satisfiesInference[v: Valuation, a: Argument, i: Inference] {
  (all u: i.premises |
    (i.discharges & u.(dependsOn[a])) in v.trueStatements
      implies u in v.trueStatements)
  implies i.conclusion in v.trueStatements
}
```

## 2 Theories

Two sets of constraints are used:

- The **logical theory** *T_L* consists of all logical relations of the model.
- The **debate theory** *T_D* consists of all logical relations and all inferences.

Undercuts add no constraint to either theory, and *T_D* contains undercut inferences like all others.

In *T_D*, each inference is read relative to every argument that contains it. An inference that belongs to no argument is read as (∧ premises) → conclusion; documents do not give rise to such inferences (RFC 0001, §4.4).

```alloy
-- The two theories of a model.
abstract sig Theory {}
one sig LogicalTheory, DebateTheory extends Theory {}

-- v satisfies theory t: it satisfies every logical relation and, for the
-- debate theory, every inference, read within each of its arguments.
pred satisfies[v: Valuation, t: Theory] {
  all l: LogicalRelation | satisfiesRelation[v, l]
  t = DebateTheory implies {
    all a: Argument, i: a.inferences | satisfiesInference[v, a, i]
    all i: Inference - Argument.inferences |
      i.premises in v.trueStatements implies i.conclusion in v.trueStatements
  }
}
```

*T_L* translates `equivalent`, `contradictory` and `exclusive` into clauses with two literals. If, in addition, every `exhaustive` relation has exactly two members, *T_L* is a 2-SAT problem: its consistency and its entailments between pairs of statements can be decided in polynomial time. Otherwise, *T_L*, like *T_D*, is a general SAT problem.

## 3 Consistency and entailment

A theory *T* is **consistent** if some valuation satisfies it. *T* **entails** a formula φ, written *T* ⊨ φ, if every valuation that satisfies *T* also satisfies φ. A debate is consistent if its debate theory is.

```alloy
-- t is consistent: some valuation satisfies it.
pred consistent[t: Theory] {
  some v: Valuation | satisfies[v, t]
}
```

The debate theory entails that the premises of an argument together imply its main conclusion, provided the argument's inferences are not cyclic. More generally, it entails of every statement *s* in the argument that what *s* depends on implies *s*. Discharged assumptions that are not premises are not needed: in `<Reductio>`, (2) and (4) alone imply (5).

## 4 Relations between statements

A theory constrains which truth values two statements can take together. For example, if the debate contains the inference from *A* to *B*, no valuation that satisfies *T_D* makes *A* true and *B* false, even if no logical relation links *A* and *B*. Classical anchoring, defined below, needs two such relations. Under a theory *T*,

- *s1* **implies** *s2* if every valuation that satisfies *T* and makes *s1* true also makes *s2* true (*T* ⊨ *s1* → *s2*),
- *s1* and *s2* are **contrary** if no valuation that satisfies *T* makes both true (*T* ⊨ ¬(*s1* ∧ *s2*)).

Other relations, such as equivalence (implication in both directions), can be defined in the same way, but nothing here uses them. All of these relations are informative only if *T* is consistent. If no valuation satisfies *T*, any two statements trivially imply each other and are contrary.

```alloy
-- Relative to t, s1 implies s2: every valuation that satisfies t and
-- makes s1 true makes s2 true.
pred classicallyImplies[t: Theory, s1, s2: Statement] {
  all v: Valuation | satisfies[v, t] implies
    (s1 in v.trueStatements implies s2 in v.trueStatements)
}

-- Relative to t, s1 and s2 are contrary: no valuation that satisfies t
-- makes both true.
pred classicallyContrary[t: Theory, s1, s2: Statement] {
  all v: Valuation | satisfies[v, t] implies
    not (s1 + s2 in v.trueStatements)
}
```

## 5 Classical anchoring

Classical anchoring is the anchoring of RFC 0001 (§3.6) with logical facts read classically. It keeps what nodes give and assume, and changes only the facts a relation can be anchored in. Relative to a theory *T*, where *n1* gives *c* and *n2* assumes *p*,

- a support from *n1* to *n2* is anchored in the fact that *c* implies *p* under *T*,
- an attack from *n1* to *n2* is anchored in the fact that *c* and *p* are contrary under *T*.

The direction matters for supports: what the source gives must imply what the target assumes, not the other way round. As in RFC 0001 (§3.6.1), a support or attack between two distinct nodes is anchored if it is anchored in some such fact, and reconciliation (RFC 0001, §3.6.3), with its five statuses, applies unchanged.

```alloy
-- The classical facts a support from n1 to n2 is anchored in, relative
-- to t, as pairs c -> p: n1 gives c, n2 assumes p, and c implies p.
fun classicalSupportAnchoredIn[t: Theory, n1, n2: Node]: Statement -> Statement {
  { c: n1.gives, p: n2.assumes | classicallyImplies[t, c, p] }
}

-- The classical facts an attack from n1 to n2 is anchored in, relative
-- to t, as pairs c -> p: n1 gives c, n2 assumes p, and c and p are contrary.
fun classicalAttackAnchoredIn[t: Theory, n1, n2: Node]: Statement -> Statement {
  { c: n1.gives, p: n2.assumes | classicallyContrary[t, c, p] }
}

-- n1 -> n2 is in classicallyAnchoredSupports[t] iff a support from n1
-- to n2 is classically anchored relative to t.
fun classicallyAnchoredSupports[t: Theory]: Node -> Node {
  { n1, n2: Node | n1 != n2 and some classicalSupportAnchoredIn[t, n1, n2] }
}

-- n1 -> n2 is in classicallyAnchoredAttacks[t] iff an attack from n1
-- to n2 is classically anchored relative to t.
fun classicallyAnchoredAttacks[t: Theory]: Node -> Node {
  { n1, n2: Node | n1 != n2 and some classicalAttackAnchoredIn[t, n1, n2] }
}
```

Classical anchoring is normally taken relative to the debate theory, which assumes that all inferences are valid. Relative to the logical theory, it does not depend on that assumption. Relative to *T_D*, two consequences follow:

- **Classical anchoring extends anchoring in logical facts.** Every relation that is anchored in a logical fact is also classically anchored, because the equivalence and conflict of RFC 0001 (§3.4.2) are classically sound: equivalent statements imply each other, and conflicting statements are contrary. Attacks anchored only in undercuts need not be: classical anchoring does not take undercuts into account, so such an attack may be confirmed in RFC 0001, but unanchored here.
- **Anchoring is relative to the whole debate.** A relation can be anchored through the inferences of any argument. In particular, an argument's own inferences anchor supports between its steps: if one of its inferences has the single premise *A* and the conclusion *B*, a support from *A* to *B* is classically anchored, and implicit unless asserted.

Classical anchoring is informative only if the theory is consistent. An inconsistent theory entails every formula, so every support and every attack would be anchored. Relative to an inconsistent theory, classical anchoring is therefore not used, and the diagnostic `inconsistentLogicalTheory` or `inconsistentDebateTheory` is reported instead.

## 6 Positions

A *position* is the stance of a proponent towards some statements of the debate: the statements it accepts and those it rejects. A position is partial. It need not take a stand on every statement, and it does not accept or reject a statement it is silent about. Unlike valuations, positions are entities: they are given, not derived, have a label, typically the name of the proponent, and may carry metadata.

```alloy
-- A position accepts some statements and rejects others.
sig Position extends Entity {
  label:    one Label,       -- display name, possibly empty, not necessarily unique
  accepted: set Statement,
  rejected: set Statement
}

-- No position both accepts and rejects a statement.
fact positionsAreUnambiguous {
  all q: Position | no q.accepted & q.rejected
}
```

A valuation *extends* a position if it makes every accepted statement true and every rejected statement false. Relative to a theory *T*, a position is

- **coherent** if some valuation that satisfies *T* extends it,
- **closed** if it accepts every statement that all these valuations make true, and rejects every statement they all make false,
- **complete** if it accepts or rejects every statement.

A coherent position is one a proponent can hold without contradicting the debate; a closed one makes explicit everything it commits its proponent to. Two positions are **compatible** under *T* if a single valuation that satisfies *T* extends both, so that their proponents can come to agree without giving anything up.

```alloy
-- v extends q: v makes q's accepted statements true and its rejected
-- statements false.
pred extendsPosition[v: Valuation, q: Position] {
  q.accepted in v.trueStatements
  no q.rejected & v.trueStatements
}

-- Relative to t, q is coherent: some valuation that satisfies t extends q.
pred coherent[t: Theory, q: Position] {
  some v: Valuation | satisfies[v, t] and extendsPosition[v, q]
}

-- Relative to t, q is closed: q accepts (rejects) every statement that
-- all valuations satisfying t and extending q make true (false).
pred closed[t: Theory, q: Position] {
  all s: Statement {
    (all v: Valuation | satisfies[v, t] and extendsPosition[v, q]
       implies s in v.trueStatements) implies s in q.accepted
    (all v: Valuation | satisfies[v, t] and extendsPosition[v, q]
       implies s not in v.trueStatements) implies s in q.rejected
  }
}

-- q takes a stand on every statement.
pred complete[q: Position] {
  q.accepted + q.rejected = Statement
}

-- Relative to t, q1 and q2 are compatible: some valuation that
-- satisfies t extends both.
pred compatible[t: Theory, q1, q2: Position] {
  some v: Valuation | satisfies[v, t] and extendsPosition[v, q1]
    and extendsPosition[v, q2]
}
```

An incoherent position is closed in a trivial sense, since no valuation extends it. Closure is therefore informative only for coherent positions. Relative to an inconsistent theory, every position is incoherent.

Where positions come from is left open (see [§9 Unresolved questions](#9-unresolved-questions)).

## 7 Diagnostics

These diagnostics follow the conventions of RFC 0001 (§5).

| Check | Severity | Flags |
|---|---|---|
| `inconsistentLogicalTheory` | WARNING | the logical theory is inconsistent |
| `inconsistentDebateTheory` | WARNING | the debate theory is inconsistent |
| `inconsistentPremises` | WARNING | an argument whose premises are jointly inconsistent with the logical theory |
| `undercutInference` | WARNING | an inference that is undercut |
| `incoherentPosition` | WARNING | a position that is incoherent relative to the debate theory |

```alloy
-- WARNING. The logical theory is inconsistent.
pred inconsistentLogicalTheory[d: Debate] {
  not consistent[LogicalTheory]
}

-- WARNING. The debate theory is inconsistent.
pred inconsistentDebateTheory[d: Debate] {
  not consistent[DebateTheory]
}

-- WARNING. The premises of a reconstructed argument are jointly
-- inconsistent with the logical theory.
pred inconsistentPremises[a: Argument] {
  some a.inferences
  no v: Valuation |
    satisfies[v, LogicalTheory] and premisesOf[a] in v.trueStatements
}

-- WARNING. The inference is undercut.
pred undercutInference[i: Inference] {
  some u: Undercut | u.inference = i
}

-- WARNING. The position is incoherent relative to the debate theory.
pred incoherentPosition[q: Position] {
  not coherent[DebateTheory, q]
}
```

An undercut inference is still read as valid, although the undercut challenges just that: the classical reading does not fit the inference.

If *T_L* is inconsistent, so is *T_D*, every reconstructed argument has inconsistent premises and every position is incoherent; a tool MAY then report only `inconsistentLogicalTheory`. Likewise, if *T_D* is inconsistent, a tool MAY report only `inconsistentDebateTheory` instead of `incoherentPosition`.

Several diagnostics of RFC 0001 (§5) detect special cases of these checks without SAT solving: `equivalentAndContradictory` and `selfConflictingStatement` (an inconsistent or restrictive logical theory), and `conflictingPremises` and `premiseConflictsWithConclusion` (inconsistent premises).

## 8 Limitations

- **Defeasible inferences** are not covered. Every inference is read as valid, and undercuts have no effect on the theories or on classical anchoring.
- **Reasoning under inconsistency** is not covered. Once a theory is inconsistent, it entails everything; maximal consistent subsets or a paraconsistent semantics could be added later.
- **Linked anchoring**, where a statement anchors a relation only together with other statements, is not covered.

## 9 Unresolved questions

- **Source of positions.** It is open whether positions are written in Argdown documents at all, or loaded separately, for example from survey data, annotations or model outputs, and added to a model built from a document. If they are written in documents, they need a notation, such as a block that names a proponent and lists the statements it accepts and rejects.
- **Positions on arguments.** A proponent may accept or reject an argument as a whole, or one of its inferences. Positions here range over statements only.

## Appendix A: Checking the specification

This appendix is non-normative. Its Alloy commands, and the predicate `allValuations` they use, do not add to the specification; they test it.

### A.1 Running the Alloy module

The Alloy blocks of RFC 0001, followed by those of this document, form one Alloy module. Run it as described in RFC 0001, §B.1, but extract the blocks of both documents:

```sh
awk '/^```alloy$/ { f = 1; next } /^```$/ { f = 0 } f' \
  rfcs/0001-argdown-language-definition.md \
  rfcs/0002-argdown-extension-classical-semantics.md > argdown-classical.als
```

The order of the files matters only for readability; Alloy resolves names regardless of order. The expected outcome is again: every `check` finds no counterexample, and every `run` finds an instance. This covers the commands of RFC 0001 as well.

### A.2 Complete valuations

Entailment quantifies over all valuations, but an Alloy instance contains only some of them. The definitions above are therefore correct only in instances that contain every valuation. The following predicate states this: if there is one valuation, and flipping any single statement in any valuation yields another valuation, then every assignment of truth values is a valuation.

```alloy
-- Valuations cover all truth assignments.
pred allValuations {
  some Valuation
  all v: Valuation, s: Statement | some w: Valuation |
    w.trueStatements = v.trueStatements - s + (s - v.trueStatements)
}
```

It is not a fact, because it would force 2^*n* valuations for *n* statements on every command. Commands that use entailment, consistency or the diagnostics assume it explicitly.

### A.3 Exploring classical semantics

The first two checks confirm that the equivalence and conflict of RFC 0001 (§3.4.2) are classically sound. They do not need `allValuations`: a counterexample would be a single valuation that satisfies *T_L* but violates a derived equivalence or conflict.

```alloy
-- Equivalence, as derived in RFC 0001, is classically sound.
check equivalenceIsSound {
  all v: Valuation | satisfies[v, LogicalTheory] implies
    all s1, s2: Statement | s1 -> s2 in equivalence implies
      (s1 in v.trueStatements iff s2 in v.trueStatements)
} for 2 but 3 Statement, 10 Entity

-- Conflict, as derived in RFC 0001, is classically sound.
check conflictIsSound {
  all v: Valuation | satisfies[v, LogicalTheory] implies
    no s1, s2: Statement |
      s1 -> s2 in conflicts and s1 + s2 in v.trueStatements
} for 2 but 3 Statement, 10 Entity
```

The premises of an acyclic argument imply its main conclusion under the debate theory. This too holds for each valuation separately.

```alloy
-- The debate theory entails that an argument's premises imply its main
-- conclusion.
check premisesImplyMainConclusion {
  all v: Valuation, a: Argument |
    satisfies[v, DebateTheory] and not cyclicInferences[a]
      and premisesOf[a] in v.trueStatements
    implies finalConclusionsOf[a] in v.trueStatements
} for 2 but 5 Statement, 3 Inference, 1 Argument, 1 Valuation, 10 Entity

-- A conditional proof. The premise is true, all other statements are
-- false. Only the discharge rules this valuation out: the conclusion of
-- each inference is true whenever its premises are.
run conditionalProof {
  some v: Valuation, a: Argument, disj i, j: a.inferences,
      disj x, p, m, c: Statement {
    i.premises = x + p and no i.discharges and i.conclusion = m
    j.premises = m and j.discharges = x and j.conclusion = c
    premisesOf[a] = p
    v.trueStatements = p
    all k: a.inferences |
      k.premises in v.trueStatements implies k.conclusion in v.trueStatements
    not satisfies[v, DebateTheory]
  }
} for 2 but 4 Statement, 8 Entity

-- A reductio. The assumption contradicts the main conclusion, and only
-- one of the two last premises depends on it.
run reductio {
  some v: Valuation, a: Argument, disj i, j: a.inferences,
      disj x, p, m, n, c: Statement {
    i.premises = x + p and no i.discharges and i.conclusion = m
    j.premises = m + n and j.discharges = x and j.conclusion = c
    premisesOf[a] = p + n
    some l: Contradictory | l.members = x + c
    satisfies[v, DebateTheory]
    premisesOf[a] in v.trueStatements
  }
} for 2 but 5 Statement, 10 Entity
```

Classical anchoring extends anchoring in logical facts. Both compare what nodes give and assume, and differ only in the facts they use. So it suffices that every logical fact of RFC 0001 is also a classical fact under *T_D*. Again, a counterexample would be a single valuation.

```alloy
-- Equivalent statements imply each other, and conflicting statements are
-- contrary, relative to the debate theory.
check classicalAnchoringExtendsAnchoring {
  all s1, s2: Statement {
    s1 -> s2 in equivalence implies classicallyImplies[DebateTheory, s1, s2]
    s1 -> s2 in conflicts implies classicallyContrary[DebateTheory, s1, s2]
  }
} for 2 but 3 Statement, 1 Valuation, 10 Entity
```

The remaining commands assume `allValuations` and limit the model to two or three statements, for which four or eight valuations suffice.

```alloy
-- A consistent debate with a support that is classically anchored,
-- but not anchored.
run classicalOnlySupport {
  allValuations
  consistent[DebateTheory]
  some (classicallyAnchoredSupports[DebateTheory] - anchoredSupports)
} for 2 but 2 Statement, 4 Valuation, 6 Entity

-- A consistent debate with an attack that is anchored in an undercut,
-- but not classically anchored.
run undercutOnlyAttack {
  allValuations
  consistent[DebateTheory]
  some n: Node, a: Argument | some attackAnchoredInUndercut[n, a]
    and n -> a in anchoredAttacks - classicallyAnchoredAttacks[DebateTheory]
} for 2 but 2 Statement, 4 Valuation, 6 Entity

-- A position that is coherent with the logical theory, but becomes
-- incoherent once the inferences are taken into account.
run incoherentThroughInferences {
  allValuations
  consistent[DebateTheory]
  some q: Position |
    coherent[LogicalTheory, q] and not coherent[DebateTheory, q]
} for 2 but 3 Statement, 8 Valuation, 10 Entity

-- A complete, coherent position is extended by exactly one valuation
-- that satisfies the debate theory.
check completeCoherentPositionsAreValuations {
  allValuations implies all q: Position |
    complete[q] and coherent[DebateTheory, q] implies
      one v: Valuation | satisfies[v, DebateTheory] and extendsPosition[v, q]
} for 2 but 3 Statement, 8 Valuation, 10 Entity
```

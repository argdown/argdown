# Classical Semantics for Argdown

| | |
|---|---|
| **RFC** | (unassigned) |
| **Title** | Classical Semantics for Argdown |
| **Status** | Draft |
| **Authors** | Gregor Betz |
| **Created** | 2026-12-01 |
| **Related** | RFC 0001 (Argdown language definition) |

<!-- 
Design this as a classic extension of argdown core semantics AND syntax!

-->

The Argdown model (RFC 0001) gives logical relations an intended reading, but no semantics: nothing in it says which combinations of true and false statements a model allows. Classical semantics supplies this. Every statement is read as a propositional atom, every logical relation and every inference as a constraint on truth values. On that basis, this document defines when a debate is consistent, which statements entail or exclude each other, and a stronger, classical form of dialectical grounding.

Inferences are read **deductively**: an inference says that its conclusion is true whenever all its premises are. Classical semantics thus assumes that every inference in the model is valid.

Like grounding, everything defined here is derived and never stored. The Alloy blocks of this document extend the Alloy module of RFC 0001, and use its names without further notice.

## Valuations

A *valuation* assigns a truth value to every statement. In Alloy, a valuation is an auxiliary atom that lists the statements it makes true. Valuations are not entities of a model; they only serve to state the semantics.

```alloy
-- A valuation makes some statements true and all others false.
sig Valuation {
  trueStatements: set Statement
}
```

A valuation *satisfies* a logical relation if it gives the relation's members the truth values its type allows:

| Type | Satisfied iff | Formula |
|---|---|---|
| `equivalent` | both members are true, or both are false | *s1* ↔ *s2* |
| `contradictory` | exactly one member is true | *s1* ↔ ¬*s2* |
| `exclusive` | at most one member is true | ¬(*si* ∧ *sj*) for all *i* < *j* |
| `exhaustive` | at least one member is true | *s1* ∨ … ∨ *sn* |

It satisfies an inference if it makes the conclusion true or some premise false: (∧ premises) → conclusion.

```alloy
-- v satisfies a logical relation.
pred satisfiesRelation[v: Valuation, l: LogicalRelation] {
  l in Equivalent    implies (l.members in v.trueStatements
                              or no (l.members & v.trueStatements))
  l in Contradictory implies one  (l.members & v.trueStatements)
  l in Exclusive     implies lone (l.members & v.trueStatements)
  l in Exhaustive    implies some (l.members & v.trueStatements)
}

-- v satisfies an inference: if all premises are true, so is the conclusion.
pred satisfiesInference[v: Valuation, i: Inference] {
  i.premises in v.trueStatements implies i.conclusion in v.trueStatements
}
```

## Theories

Two sets of constraints are used:

- The **logical theory** *T_L* consists of all logical relations of the model.
- The **debate theory** *T_D* consists of all logical relations and all inferences.

In Alloy, the two theories are atoms, so that the definitions below can take a theory as a parameter.

```alloy
-- The two theories of a model.
abstract sig Theory {}
one sig LogicalTheory, DebateTheory extends Theory {}

-- v satisfies theory t: it satisfies every logical relation and, for the
-- debate theory, every inference.
pred satisfies[v: Valuation, t: Theory] {
  all l: LogicalRelation | satisfiesRelation[v, l]
  t = DebateTheory implies all i: Inference | satisfiesInference[v, i]
}
```

*T_L* translates `equivalent`, `contradictory` and `exclusive` into clauses with two literals. If, in addition, every `exhaustive` relation has exactly two members, *T_L* is a 2-SAT problem: its consistency and its entailments between pairs of statements can be decided in polynomial time. Otherwise, *T_L*, like *T_D*, is a general SAT problem.

## Consistency and entailment

A theory *T* is **consistent** if some valuation satisfies it. *T* **entails** a formula φ, written *T* ⊨ φ, if every valuation that satisfies *T* also satisfies φ. A debate is consistent if its debate theory is.

Both notions quantify over all valuations. In Alloy, a quantifier over `Valuation` ranges only over the valuations of an instance, so the Alloy definitions below are correct only in instances that contain every valuation. The predicate `allValuations` states this condition. It needs no quantification over sets: if there is one valuation, and flipping the truth value of any single statement in any valuation yields another valuation, then every assignment of truth values is a valuation.

```alloy
-- Valuations cover all truth assignments: there is one, and flipping
-- any single statement in any valuation yields another valuation.
pred allValuations {
  some Valuation
  all v: Valuation, s: Statement | some w: Valuation |
    w.trueStatements = v.trueStatements - s + (s - v.trueStatements)
}

-- t is consistent: some valuation satisfies it.
pred consistent[t: Theory] {
  some v: Valuation | satisfies[v, t]
}
```

`allValuations` is a predicate, not a fact. As a fact, it would force every instance to contain 2^*n* valuations for *n* statements, and so restrict every other command to very small models. Commands that rely on classical semantics assume it explicitly (see [Exploring classical semantics](#exploring-classical-semantics)).

## Relations between statements

Relative to a consistent theory *T*, two statements *s1* and *s2* stand in a relation if *T* entails the corresponding formula:

| Relation | *T* entails |
|---|---|
| *s1* **implies** *s2* | *s1* → *s2* |
| *s1* and *s2* are **contrary** | ¬(*s1* ∧ *s2*) |
| *s1* and *s2* are **subcontrary** | *s1* ∨ *s2* |
| *s1* and *s2* are **equivalent** | *s1* ↔ *s2* (mutual implication) |
| *s1* and *s2* are **contradictory** | *s1* ↔ ¬*s2* (contrary and subcontrary) |

If *T* entails none of these formulas, *s1* and *s2* are *independent* under *T*. The first three relations are basic; the last two are combinations of them.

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

-- Relative to t, s1 and s2 are subcontrary: every valuation that
-- satisfies t makes at least one of them true.
pred classicallySubcontrary[t: Theory, s1, s2: Statement] {
  all v: Valuation | satisfies[v, t] implies
    some (s1 + s2) & v.trueStatements
}
```

These relations generalise those of dialectical grounding: whenever two statements are equivalent, or conflict, in the sense of grounding, they are equivalent, or contrary, under *T_L*, and hence under *T_D*. The converse does not hold. For example, under *T_L* two `contradictory` relations in a row make their outer members equivalent, and `exclusive`(*A*, *B*) together with `exhaustive`(*B*, *C*) makes *A* imply *C*; grounding derives neither.

## Classical grounding

Classical grounding is the grounding of RFC 0001 with entailment read classically. It keeps what nodes give and assume, and changes only the condition on witnesses. Relative to a theory *T*, a pair of statements *c*, *p*, where *n1* gives *c* and *n2* assumes *p*, is

- a witness for a support from *n1* to *n2* if *c* implies *p* under *T*,
- a witness for an attack from *n1* to *n2* if *c* and *p* are contrary under *T*.

The direction matters for supports: what the source gives must imply what the target assumes, not the other way round. As before, a support or attack between two distinct nodes is grounded if it has a witness, and reconciliation, with its four statuses, applies unchanged.

```alloy
-- The classical witnesses of a support from n1 to n2, relative to t.
fun classicalSupportWitnesses[t: Theory, n1, n2: Node]: Statement -> Statement {
  { c: n1.gives, p: n2.assumes | classicallyImplies[t, c, p] }
}

-- The classical witnesses of an attack from n1 to n2, relative to t.
fun classicalAttackWitnesses[t: Theory, n1, n2: Node]: Statement -> Statement {
  { c: n1.gives, p: n2.assumes | classicallyContrary[t, c, p] }
}

-- n1 -> n2 is in classicallyGroundedSupports[t] iff a support from n1 to n2
-- is classically grounded relative to t.
fun classicallyGroundedSupports[t: Theory]: Node -> Node {
  { n1, n2: Node | n1 != n2 and some classicalSupportWitnesses[t, n1, n2] }
}

-- n1 -> n2 is in classicallyGroundedAttacks[t] iff an attack from n1 to n2
-- is classically grounded relative to t.
fun classicallyGroundedAttacks[t: Theory]: Node -> Node {
  { n1, n2: Node | n1 != n2 and some classicalAttackWitnesses[t, n1, n2] }
}
```

Classical grounding is normally taken relative to the debate theory, which assumes that all inferences are valid. Relative to the logical theory, it does not depend on that assumption. Relative to *T_D*, three consequences follow:

- **Classical grounding extends grounding.** Every relation that is grounded is also classically grounded, because equivalence and conflict are classically sound.
- **Grounding is relative to the whole debate.** A relation can be grounded through the inferences of any argument. In particular, an argument's own inferences ground supports between its steps: if one of its inferences has the single premise *A* and the conclusion *B*, a support from *A* to *B* is classically grounded, and implicit unless asserted.
- **Rebuttals can ground attacks on arguments.** If an argument derives its main conclusion *C* from a single premise *p*, possibly in several steps, then ¬*C* and *p* are contrary under *T_D*. An attack from a node that gives ¬*C* is then grounded against the argument itself, through *p*. With several premises, this holds only if *T_D* entails the other premises; conflict with premises jointly is not covered.

Classical grounding is informative only if the theory is consistent. An inconsistent theory entails every formula, so every support and every attack would be grounded. Relative to an inconsistent theory, classical grounding is therefore not used, and the diagnostic `inconsistentLogicalTheory` or `inconsistentDebateTheory` is reported instead.

## Exploring classical semantics

The first two checks confirm that grounding is sound with respect to classical semantics. They do not need `allValuations`: a counterexample would be a single valuation that satisfies *T_L* but violates a derived equivalence or conflict.

```alloy
-- Equivalence, as derived for grounding, is classically sound.
check equivalenceIsSound {
  all v: Valuation | satisfies[v, LogicalTheory] implies
    all s1, s2: Statement | s1 -> s2 in equivalence implies
      (s1 in v.trueStatements iff s2 in v.trueStatements)
} for 5 but 20 Entity

-- Conflict, as derived for grounding, is classically sound.
check conflictIsSound {
  all v: Valuation | satisfies[v, LogicalTheory] implies
    no s1, s2: Statement |
      s1 -> s2 in conflicts and s1 + s2 in v.trueStatements
} for 5 but 20 Entity
```

The remaining commands use classical entailment and therefore assume `allValuations`. They limit the model to three statements, for which eight valuations suffice.

```alloy
-- Classical grounding extends grounding.
check classicalGroundingExtendsGrounding {
  allValuations implies {
    groundedSupports in classicallyGroundedSupports[DebateTheory]
    groundedAttacks  in classicallyGroundedAttacks[DebateTheory]
  }
} for 3 but 3 Statement, 8 Valuation, 12 Entity

-- A consistent debate with a support that is classically grounded,
-- but not grounded.
run classicalOnlySupport {
  allValuations
  consistent[DebateTheory]
  some (classicallyGroundedSupports[DebateTheory] - groundedSupports)
} for 3 but 3 Statement, 8 Valuation, 12 Entity
```

## Diagnostics

These diagnostics follow the conventions of RFC 0001. Like the notions they rely on, they are correct only in instances that contain every valuation (`allValuations`).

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
```

If *T_L* is inconsistent, so is *T_D*, and every reconstructed argument has inconsistent premises; a tool MAY then report only `inconsistentLogicalTheory`.

Several diagnostics of RFC 0001 detect special cases of these checks without SAT solving: `equivalentAndContradictory` and `selfConflictingStatement` (an inconsistent or restrictive logical theory), and `conflictingPremises` and `premiseConflictsWithConclusion` (inconsistent premises).

## Limitations

- **Defeasible inferences** are not covered. Every inference is read as valid.
- **Reasoning under inconsistency** is not covered. Once a theory is inconsistent, it entails everything; maximal consistent subsets or a paraconsistent semantics could be added later.
- **Linked grounding**, where a statement grounds a relation only together with other statements, is not covered.

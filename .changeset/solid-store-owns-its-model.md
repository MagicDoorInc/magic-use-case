---
"@magicdoor/magic-use-case-solid": patch
---

`usePresenter` keeps its own copy of each model. Solid's `reconcile` patches what it was handed in place, so a model that held one object in two places (rows laid out for the screen and again for printing) could show one row with another row's text after the rows moved, and the store rewrote the model a presenter shares with other screens.

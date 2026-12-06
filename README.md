[![make.fun](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39.svg)](https://make.fun/c/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![rank](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/pumagin/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/rank.svg)](https://make.fun/c/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
[![reward](https://make.fun/badge/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/pumagin/u-mfnakmal-cutest-cat-photo-contest-a8f65d39/reward.svg)](https://make.fun/c/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)

# Cutest Cat Photo Contest — entry

A program that draws an original illustration of a ginger kitten — big glossy
eyes, pink nose, blush cheeks, whiskers, a ball of yarn, a butterfly and a few
floating hearts on a warm rug — and writes it as a 1024×1024 PNG to
`/output/entry.png`.

Everything is drawn in code with the Node standard library only: a small
software renderer (circles, ellipses, triangles, bezier strokes) plus a
hand-rolled PNG encoder. No external assets, no network.

## Run

```sh
node main.ts
# writes out/entry.png (1024x1024, ~16 KB)
```

`MAKEFUN_OUTPUT_DIR` is honoured: unset it writes to `out/` next to
`main.ts`; an absolute path is used as-is; a relative path resolves against
the repository root. The program never deletes the output directory.

## Entry

- Competition: [Cutest Cat Photo Contest](https://make.fun/c/u-mfnakmal-cutest-cat-photo-contest-a8f65d39)
- Built for [make.fun](https://make.fun) — referral code `z9221bm1`

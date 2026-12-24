# Flappy Animals Art Bible

**Status: approved on 23 December 2026 (Milestone 4, gate 1).** All three animals
are generated and in the game (see `manifest.json`). Each batch needs a
separate credit approval. Milestones 2 and 3, the
Android test and the remaining Milestone 1 checks are postponed.

## Look

Chunky, rounded, friendly toys: flat colour with one soft shadow and one small
highlight. Readable at a glance on a phone while moving.

## Animals

| Animal | Role | Silhouette cue | Wing | Body | Belly or accent |
| --- | --- | --- | --- | --- | --- |
| Pip, a chick | Master character, starter | Round, with a three-feather tuft | Short feathered wing | `#FFC93C` | `#FFF1B8`, beak `#F2792B` |
| Waddle, a penguin | Unlock | Egg shape, pointed tail | Flipper | `#2F4B7C` | `#F7FAFF`, beak `#FF9F1C` |
| Rusty, a fox | Unlock | Tall ears, big white-tipped tail | Small clip-on style wing | `#E8622C` | `#FFF4E6`, ears `#5B2A1E` |

## Environments

| Theme | Sky | Far layer | Near layer | Ground | Obstacle |
| --- | --- | --- | --- | --- | --- |
| Sunny Meadow | `#8ECAE6` | `#BFE3C0` | `#7CC27A` | `#E9C46A` | Bamboo posts `#2A9D8F`, caps `#1F776D` |
| Frosty Morning | `#C9D6F5` | `#E3E9FB` | `#A9BCE6` | `#F2F6FF` | Ice pillars `#5E8FD6`, caps `#3D6BB3` |

Backgrounds use lower contrast than characters and obstacles, and have no
outlines.

## Rules

- **Light:** one source, top left at 45 degrees, in every asset.
- **Shading:** base colour, one shadow tone on the lower right (about 20%
  darker), one highlight on the upper left. No gradients across the whole body.
- **Outline:** `#16324F` on characters, coins and obstacles. About 30 px on a
  1024 px master, the same weight everywhere.
- **Shapes:** circles and soft rectangles. No sharp points under 20 px radius.
- **Proportions:** head and body are one mass. The eye is about 22% of body
  width. Feet are tiny or tucked.
- **Material:** matte, like painted vinyl. No fur or feather texture, no gloss.
- **View:** strict side view, facing right, one eye and the near wing visible.

## Fit with the game

- A 1024 px character canvas covers 48 by 48 world units.
- The body is a circle about 680 px across, centred on the canvas. The game's
  hitbox sits inside it, so ears, tails and wings never cause a hit.
- Nothing comes closer than 82 px (8%) to the canvas edge.

## Parts

Each animal ships as `body` (without wing or eye), `wing`, `eye_open` and
`eye_closed`. The body behind the wing is fully painted. Each animal records its
own normalized anchors for wing pivot, eye, hat, glasses and scarf.

## Export

- sRGB PNG with transparency, 1024 px square masters.
- Names like `animal_fox_wing.png`.
- Gameplay atlases (one for the animals, one per environment's obstacles) of at
  most 2048 px square with 4 px gutters. Backgrounds are separate files.

## Do and do not

| Do | Do not |
| --- | --- |
| Keep each silhouette recognisable when filled solid black | Rely on colour alone to tell animals apart |
| Use the outline colour for the darkest lines | Use pure black |
| Leave the background fully transparent | Add ground shadows, glows or scenery |
| Keep one consistent eye style | Draw mouths or expressions that need extra frames |
| Keep accessories as separate files | Paint hats or scarves onto an animal |

## Review checklist

Check each asset on white, on `#16324F` and on both skies, then all three animals
side by side at 100 px tall.

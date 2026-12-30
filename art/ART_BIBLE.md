# Flappy Animals Art Bible

**Status: approved on 23 December 2026 (Milestone 4, gate 1).** Revised on 24
December 2026: animals jump with their legs instead of flapping wings, and are
drawn as whole poses (see `manifest.json`). Each batch needs a separate credit
approval.

## Look

Chunky, rounded, friendly toys: flat colour with one soft shadow and one small
highlight. Readable at a glance on a phone while moving.

## Animals

| Animal | Role | Silhouette cue | Limbs in a jump | Body | Belly or accent |
| --- | --- | --- | --- | --- | --- |
| Pip, a chick | Master character, starter | Round, with a three-feather tuft | Legs trail, wing swept back | `#FFC93C` | `#FFF1B8`, beak `#F2792B` |
| Waddle, a penguin | Unlock | Egg shape, pointed tail | Belly-first, flippers swept back; feet forward and flippers out when falling | `#2F4B7C` | `#F7FAFF`, beak `#FF9F1C` |
| Rusty, a fox | Unlock | Tall ears, big white-tipped tail | Front paws and hind legs, no wing | `#E8622C` | `#FFF4E6`, ears `#5B2A1E` |

Each animal keeps its own anatomy. No animal gets wings it would not have. A
four-legged animal may have a separate head and a longer body than the birds.
Paws are the body colour, without socks.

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
- **Proportions:** chubby and young. Birds are one round mass; four-legged
  animals may have a distinct head. The eye stays large and white-ringed.
- **Material:** matte, like painted vinyl. No fur or feather texture, no gloss.
- **View:** side view, facing right, one eye visible.

## Fit with the game

- Each atlas cell is 256 px and covers 60 by 60 world units.
- The hitbox is a circle of radius 13 world units, on the chest. Tails, ears,
  noses and feet may stick out of it.
- Tilting or stretching the drawing never changes collisions.

## Poses

Every animal supplies the same poses, and one shared animation
(`src/game/rendering/pose.ts`) moves them all.

| Pose | When | Art |
| --- | --- | --- |
| `ready` | Waiting to start, with a small bob | Relaxed, standing or crouching |
| `leap` | Rising: nose up, stretched after a tap | Legs pushed back, body angled up |
| `drop` | Falling: nose down | Legs or paws reaching forward and down |
| `rest` | Landed, with a brief squash | Made from `drop` when packing |

The penguin's `drop` is the fourth figure on `concepts/bird_poses_v1.png`, tipped
12 degrees nose down when packing so that it leans like the chick. Each pose
records the point that sits on the hitbox, in `scripts/art/pack-animals.py`.

## Export

- sRGB PNG with transparency. Single masters are 1024 px square. Pose sheets give
  about 350 px per figure, which is enough for gameplay but would look soft if
  shown large, for example on a selection screen.
- Figures on one sheet share a scale.
- Gameplay atlases (one for the animals, one per environment's obstacles) of at
  most 2048 px square with 4 px gutters. Backgrounds are separate files.

## Do and do not

| Do | Do not |
| --- | --- |
| Keep each silhouette recognisable when filled solid black | Rely on colour alone to tell animals apart |
| Use the outline colour for the darkest lines | Use pure black |
| Leave the background fully transparent | Add ground shadows, glows or scenery |
| Keep one consistent eye style | Draw flapping wings to explain a jump |
| Keep accessories as separate files | Paint hats or scarves onto an animal |

## Review checklist

Check each asset on white, on `#16324F` and on both skies, then all three animals
side by side at 100 px tall.

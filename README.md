# G1589 - Geyser Heliostat

G1589 - Geyser Heliostat is a browser-based geothermal puzzle adventure. Explore a volcanic valley, rotate a heliostat mirror to redirect sunlight, and light moving energy collectors to complete each level.

## Objective

Complete the objectives shown above the game canvas. Explore the valley, turn the mirror, guide reflected sunlight onto the collectors, and use your dash where required.

### Level 1: Guided Starter

A calm introduction to the valley and its controls. Move around, rotate the mirror, light both moving collectors, and dash to finish the level. Geyser eruptions are disabled in this stage.

### Level 2: Geyser Gauntlet

Cross a wider basin and light four faster-moving collectors. Active geysers add warning and danger zones; the final objective requires dashing through an active geyser's marked ring.

## Controls

| Action | Control |
| --- | --- |
| Move | `W`, `A`, `S`, `D` or the arrow keys |
| Rotate the mirror | `Q` and `E` |
| Dash | Hold `Shift` |
| Pause or resume | `P` |
| Restart the current level | `R` |
| Toggle sound | Use the Sound button on the title screen or in the game HUD |

## Batteries and Dash

The dash is powered by two batteries. Both drain while you dash and recharge after you release the dash control. Battery levels are shown in the game HUD.

## Geyser Hazards

In Level 2, geysers show a warning before erupting. An active eruption is marked by a danger ring. Entering an active danger zone slows the player's movement; the current game has no health-based damage or lose condition. Dashing through an active ring is required to complete Level 2.

## Sound

Use the Sound button on the title screen or in the game HUD to turn game audio on or off.

## Winning and Replay

Complete all four objectives in a level to display its victory screen. Choose **Replay** to restart that level, or **Choose a level** to return to the level selector.

## Run the Game

Open `index.html` in a modern web browser. The project is a static browser game and does not require a build step.

## Technologies

- HTML
- CSS
- JavaScript
- HTML5 Canvas

## Testing Summary

- Both levels tested in the browser.
- Collector movement and spacing tested.
- Pause and restart tested.
- Battery drain/recharge and sound controls tested.
- Responsive layouts tested at desktop, 375 px, and 320 px viewport widths.
- No JavaScript console errors observed during testing.

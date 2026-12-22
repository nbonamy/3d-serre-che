# Lift structures

Each installation has a lower and upper station at its surveyed coordinates. The skier uses the loading pen, with the exit on skiable snow clear of the machinery. Moving empty carriers are part of the landscape. Boarding is instant.

- The reversible Serre Chevalier cable car has opposed red cabins, broad portals, stone wings and lattice towers. The [operator’s description](https://www.serrechevalier-pass.com/fr/raquettes) distinguishes the original summit station from the rebuilt lower station at Ratier.
- The five gondola sections have distinct carriers. The [four-place Aravet cabins](https://www.youtube.com/watch?v=2r-4i76IaG0&t=15s) have rounded white shells. The [blue towers and open shed](https://www.youtube.com/watch?v=2r-4i76IaG0&t=50s) mark the base. [Red frames distinguish Ratier](https://www.youtube.com/watch?v=h4I8fp4Bc1k&t=9s). Prorel has white cabins with flat glass panes. The long glazed canopy at the Pontillas upper station takes its proportions from [La Salle-les-Alpes’ Méa plans, page 74][mea]. [Drone footage of the new lift](https://www.youtube.com/watch?v=EPujmZEAgwQ&t=44s) shows the lower station and village.
- Twelve detachable chairlifts have extended housings with dark windows over open loading lanes. Eight fixed-grip chairs have a small drive housing above the return wheel. Three-, four- and six-seat carriers reflect the [lift register][lifts] and [local guide to the equipment](https://www.brianconnais.info/glisse/ski-alpin/serre-chevalier-vallee/remontees-serre-chevalier/).
- The tow models have spare poles at the base, exposed bullwheels and slender sheave supports. Where the source contains long straight segments, intermediate supports are interpolated on the surveyed axis above the terrain. The two rope tows have low return pulleys. The five beginner carpets have entry rails and a walk-off plate.

The models are original approximations of the buildings and machinery. [Local winter photographs](https://www.brianconnais.info/glisse/photos/photos-ski-serre-chevalier-vallee/) show the red cable car, white Prorel cabins, Bachas loading fences, dark Vallons housing and tow racks. Dimensions, carrier counts, spacing, speeds and color variations are for the game.

[lifts]: https://www.skiresort.fr/domaine-skiable/serre-chevalier-briancon-chantemerle-villeneuve-la-salle-le-monetier-les-bains/remontees-mecaniques/
[mea]: https://www.lasallelesalpes.net/system/resources/W1siZiIsIjIwMjUvMDkvMTAvMTcvNDgvMzQvNmYxNmI4MzgtNWQ0MC00NTIyLWFiODMtMjgwOTdkNjZiMjIxL1LDqWdsZW1lbnQgZGUgY29uc3VsdGF0aW9uIFZGIC0gQXBwZWwgYWAgcHJvamV0cyAtIFJlc3RhdXJhbnQgZCdhbHRpdHVkZSAtIE3DqWEucGRmIl1d/R%C3%A9glement%20de%20consultation%20VF%20-%20Appel%20a%60%20projets%20-%20Restaurant%20d%27altitude%20-%20M%C3%A9a.pdf#page=74

## Trail furniture

The [winter photo series](https://www.nevasport.com/reportajes/art/54950/Conociendo-Serre-Che/comentarios/recientes/) shows stacks of coloured arrows and round piste markers. The game places the stacks in a clear shoulder ahead of a decision, using the same ordered branches as the route planner. A dark blade indicates a service such as a lift or L’Échaillon. The roundels use an original mountain design in place of unknown marker numbers. Exposed bends have short runs of open red safety mesh. Dimensions and placement are for legibility and clear sightlines.

The game tracks three different things separately. Only a named ski edge can change the piste name and grade. Direction blades and local signs use their own texture keys, even when the name matches a piste. The lift prompt only appears inside a loading pen.

Approach signs have two faces, with a matching lift pictogram on the boarding button. The lift ID selects the symbol. Ratier and Méa each have a separate carpet, and Eychauda is both a Villeneuve platter and a Monêtier chair. Positions use the free space around the loading pen. `node --test tests/serre/lift-signs.test.js` checks all 58 posts against crossings and nearby buildings.

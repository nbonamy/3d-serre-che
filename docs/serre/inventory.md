# Winter 2026–27 inventory

The [resort overview](https://www.serre-chevalier.com/fr/domaine-skiable/infos-pratiques) gives 82 pistes and 58 lifts. The [operator's opening report](https://www.serre-chevalier.com/fr/domaine-skiable/plan-pistes-interactif) provides the names, sectors and grades of 15 green, 26 blue, 28 red and 13 black pistes. Its four sector summaries list 57 lifts. The [printed plan linked on the same page](https://acrobat.adobe.com/id/urn:aaid:sc:EU:3365804f-0749-46a2-aaf9-86e056f3826a), dated 24 November 2026, shows **Serre Pelat** on the Briançon side. The game includes this surveyed platter as lift 58. Its presence on the plan does not establish an opening schedule.

The eight sector tables were compared on 22 December 2026, matching each name with its grade or lift type. Subsector lists repeat the same facilities. The interactive illustration combines some installations, including parallel tows. Ratier has a gondola and a carpet. Méa has a platter and a carpet. Prorel 1 and 2 have separate boarding areas. The zipline is a separate attraction that starts by the summit cable car.

## Survey decisions

The [local survey](../../public/serre/survey.json) covers ski area `94cb050e1e20e04e822c14216840885aea2eafcc`. It retains 275 downhill lines, 152 areas and 70 lift records. The [catalog](../../public/serre/catalog.json) groups related line fragments under one piste ID. Training areas, polygons and unmarked approaches do not add to the 82. The `mapPistes` entries are named lines on the printed plan outside that count. At Serre Pelat these are blue Dame des Neiges and red Club.

The [piste map](https://www.serre-chevalier.com/fr/domaine-skiable/plan-pistes-interactif) names five additional runs and shows the three slalom stadiums that the bulletin groups under training. They bring the in-game search to 90 destinations. The default route to a lift favours the adjacent public piste. The skier can turn onto the training lane at any time.

| Sector | Printed runs | Training lanes |
| --- | --- | --- |
| Briançon | Dame des Neiges, Club | |
| Chantemerle | | Stade Michel Canac |
| Villeneuve | ENSA | Stade Aravet |
| Monêtier | Chambran, Traverse Mioumiou | Stade du Monêtier |

Zoom in on the start map to see purple dots for FunnyCross, BoarderCross, EasyBoarder, MélèZone and two SnowPark lines. These are survey references on the open terrain. They have no dedicated park obstacles, directions or piste count.

Each playable lift uses a different geometry. The remaining twelve lift records are retained for reference.

| Sector | Survey keys and names | Reason for exclusion |
| --- | --- | --- |
| Villeneuve | `5c282db` Crêtes, `42da38e` École de Fréjus | Absent from the winter plan and report. [Local observations](https://www.serreche-ski.net/profile/3430-nrfb/content/?type=forums_topic_post) describe dismantling at both sites. |
| Villeneuve | `2f898c8` Haut 1, `e6cf06e` Haut 2, `b2e2245` Bas | Additional learner carpets outside the public lift list |
| Briançon | `1c1b75f` Prorel, `78420bc` Oursons de Pralong | Learner carpets near Pra Long, separate from the public rope tow |
| Chantemerle | `16bfca0` Ourson, `4b2cea6` Blanchot, `f2d01b1` Patou | Short carpets at the village nursery |
| Monêtier | `a28d124` Siflotte, `f078916` Neiges | Short carpets by the learner slopes |

Use `node --test tests/survey.test.js` to verify the split and `npm run validate -- --full` for actual ski connections. Regenerate the start and overview files with `node tools/serre/starts.js` after changing the network. The printed and interactive maps are reference material only. All assets needed during play ship locally.

// The tracker's script: the parts run in this order.
import "./js/settings.js";
import "./data/bastian.js";
import "./js/settings-details.js";
import "./data/details.js";
import "./data/kalin.js";
import "./data/vana.js";
import "./js/helpers.js";
import "./js/engine.js";
import "./js/render.js";
import "./js/log.js";
import "./js/popups.js";
import "./js/picker.js";
import "./js/compare.js";
import "./js/views.js";
import "./js/how-panel.js";
import { init as init0 } from "./js/engine.js";
import { init as init1 } from "./js/render.js";
import { init as initRift } from "./js/rift.js";
import { init as initSkills } from "./js/skills.js";
import { init as initAas } from "./js/aas.js";
import { init as initPaths } from "./js/paths.js";
import { init as initSpells } from "./js/spells.js";
import { init as init2 } from "./js/log.js";
import { init as initDetailsTab } from "./js/details-tab.js";
import { init as init3 } from "./js/popups.js";
import { init as initAttributes } from "./js/attributes.js";
import { init as init4 } from "./js/picker.js";
import { init as initAffinity } from "./js/affinity.js";
import { init as init5 } from "./js/compare.js";
import { init as init6 } from "./js/views.js";
import { init as init7 } from "./js/how-panel.js";
import { exposeForTests } from "./js/test-hook.js";
// start-up code of each part, in the original order
init0();
init1();
initSkills();   // was part of render.js start-up (before the rift lines)
initRift();   // was part of render.js start-up
initAas();     // drawer tab start-up lines, formerly in render.js
initPaths();
initSpells();
init2();
initDetailsTab();
init3();
initAttributes();   // was part of details.js start-up
init4();
initAffinity();   // was part of picker.js start-up
init5();
init6();
init7();
// Only in the test build (npm test): lets the tests read the tracker's workings. The real tracker has none of this.
if (import.meta.env.MODE === "test") exposeForTests();

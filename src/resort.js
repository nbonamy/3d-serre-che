import { decorations } from './serre/models.js'
import { tableView } from './serre/echaillon.js'
import { clotGauthier } from './serre/sectors/villeneuve/clot-gauthier.js'
import area from './area.js'

export default { ...area, decorations, tableView, encounters: [clotGauthier] }

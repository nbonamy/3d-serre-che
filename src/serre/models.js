import { echaillon } from './echaillon.js'
import { decorate as briancon } from './sectors/briancon/decor.js'
import { decorate as chantemerle } from './sectors/chantemerle/decor.js'
import { decorate as villeneuve } from './sectors/villeneuve/decor.js'
import { decorate as monetier } from './sectors/monetier/decor.js'

export const decorations = { resort: echaillon, briancon, chantemerle, villeneuve, monetier }

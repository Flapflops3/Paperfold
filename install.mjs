import { cpSync, copyFileSync, existsSync, mkdirSync, constants } from 'node:fs'
import { homedir } from 'node:os'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
if (args.length && !(args.length === 2 && args[0] === '--home' && args[1])) {
  throw Error('Usage: node install.mjs [--home directory]')
}
const home = resolve(args[1] || homedir())
const skill = '.agents/skills/paperfold'
const agent = '.codex/agents/paperfold.toml'
for (const entry of [skill, agent]) {
  if (!existsSync(join(root, entry))) throw Error('Missing ' + entry + '. Extract the entire archive first')
  if (existsSync(join(home, entry))) throw Error('Already installed. No files changed: ' + join(home, entry))
}
mkdirSync(dirname(join(home, agent)), {recursive:true})
cpSync(join(root, skill), join(home, skill), {recursive:true, force:false, errorOnExist:true})
copyFileSync(join(root, agent), join(home, agent), constants.COPYFILE_EXCL)
console.log('Installed Paperfold in', home, '— start a new Codex session and use $paperfold')

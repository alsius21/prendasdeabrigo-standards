# @prendasdeabrigo/standards

Criteris personals per a React i TypeScript. Node 24 o superior. Revisa patrons de codi i distribueix instruccions per a agents sense substituir les eines de format i lint del projecte.

## Instal·lació

```sh
pnpm add -D @prendasdeabrigo/standards
pnpm exec standards init
pnpm exec standards audit
pnpm exec standards check --strict --json
```

`init` afegeix `standards.json`, `AGENTS.md` i la skill `.agents/skills/prendasdeabrigo/`. No sobreescriu fitxers. Si ja hi ha instruccions, integra-hi la referència a la skill manualment. Per actualitzar-la, compara la còpia instal·lada amb la nova versió.

`audit` revisa patrons React. `check` afegeix un control bàsic d'alt a les imatges. Cap dels dos executa el linter ni el formatador. Des de l'arrel, combina `standards check` amb els scripts existents de Prettier, Biome, ESLint, Oxlint o altres eines. Exemple amb Bun: `bun run lint` si el projecte defineix l'script `lint`. Respecta els .gitignore locals. Si vens de 0.1, executa explícitament el teu linter: les regles d'Oxlint ja no s'apliquen automàticament. Sortida 0: correcte; 1: errors o avisos en mode estricte; 2: problema de configuració o execució. `standards.json` admet `strict` i `compiler` (booleans, per defecte falsos). `compiler` activa avisos sobre memoització manual, no instal·la React Compiler.

## Què es comprova

- `colocate-props` (error): detecta paràmetres JSX amb un tipus `*Props` importat per nom des de `*.types`. Declara `interface CardProps { content: CardContent }` a `Card.tsx`; només `CardContent` es comparteix si el necessiten altres consumidors.

- Error: literals de text en JSX i atributs habituals, inclosos textos accessibles. Utilitza el catàleg del projecte amb qualsevol llibreria.
- Tipus: avís per `as T` i `<T>valor`; error per `as any` i assercions encadenades directes. Es permet `as const`.
- Estils: distingeix mapes de classes (preferència per variants) de plantilles parcials de Tailwind a `className` (risc de CSS absent).
- Revisió: dades estàtiques al render, formatadors, estat dispers, components llargs, efectes i memoització.
- Revisió: formularis sense indicis de React Hook Form o TanStack Form i de validador connectat. S'accepten esquemes i funcions pròpies.
- Revisió: `fetch` directe i opcions literals dels hooks principals de TanStack Query dins de components. Extreu la consulta; deixa els estats visuals al component.

Les regles són heurístiques locals. No segueixen referències entre fitxers ni comproven que una traducció existeixi o que el servidor validi les dades. Els adaptadors de formularis i components embolcallats requereixen revisió. No es corregeix codi automàticament.

[Guia d'agents](skills/prendasdeabrigo/SKILL.md) · [Exemples](skills/prendasdeabrigo/references/examples.md)

Presets disponibles separadament: `@prendasdeabrigo/standards/tsconfig.json`, `@prendasdeabrigo/standards/oxlint.json` i `@prendasdeabrigo/standards/oxfmt.json`. El format i la comprovació de tipus són independents de `check`.

## Desenvolupament local

`pnpm install --frozen-lockfile`, `pnpm test`, `pnpm lint` i `npm pack`. Per provar el paquet abans de publicar-lo, instal·la el fitxer `.tgz` com a dependència de desenvolupament en un projecte separat.

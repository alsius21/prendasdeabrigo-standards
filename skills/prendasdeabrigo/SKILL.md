---
name: prendasdeabrigo
description: Criteris personals per desenvolupar interfícies React accessibles i mantenibles.
---

# Criteris de desenvolupament

Aplica aquests criteris a la feina pertinent. Consulta [els exemples](references/examples.md) quan calgui resoldre un patró concret.

- Respecta el gestor de paquets, el linter i el formatador del projecte. No en dupliquis les regles ni imposis cap eina.
- Encapsula els estats visuals al component amb variants o atributs data-* i tokens semàntics. Evita diccionaris dispersos de classes. Tailwind pot detectar literals complets; no construeixis noms de classes per fragments.
- Dissenya primer per a mòbil i amplia la disposició als punts de ruptura necessaris. Mantén espaiat coherent amb els tokens de Tailwind; evita valors arbitraris si un token existent serveix.
- Prioritza HTML semàntic i elements natius. Reutilitza `Badge`, `H1` i `Typography` quan el sistema els ofereixi, sense sacrificar la semàntica; crea variants reutilitzables quan un patró es repeteixi.
- Declara les props de cada component al seu `.tsx`, sense exportar-les per defecte. No creïs fitxers `.types.ts` per a props locals. Separa els contractes de dades realment compartits i reutilitza’ls dins les props.
- Col·loca components, estils, tipus i proves prop del codi que els utilitza. Extreu allò que comparteixen diversos llocs quan hi hagi una necessitat real.
- Col·loca cada estat al component més petit que el consumeix. No facis que tota la pàgina es torni a renderitzar per una interacció local.
- Extreu consultes, claus de memòria cau, peticions i transformacions a funcions de domini, hooks o carregadors de ruta. A la vista deixa la presentació de càrrega, error, buit i resultat. Prefereix opcions compartides abans que crear un hook que només afegeix indirecció. Justifica les excepcions.
- Cada formulari ha d’utilitzar React Hook Form o TanStack Form i un validador explícit (Zod, una alternativa o una funció pròpia). Reutilitza el contracte, valida també al servidor i associa els errors traduïts al camp. No gestionis manualment un estat per camp.
- Cap text visible o accessible escrit directament al codi. Utilitza el sistema de traduccions del projecte, sense imposar llibreria. Inclou errors, notificacions, plurals, textos alternatius i estats buits. No amaguis literals en variables ni concatenis fragments de frases. Comprova tots els idiomes.
- Mantén les dades estàtiques fora dels components si no depenen de renderització. Genera els textos traduïts, inclosos els `alt`, amb l'idioma actual; no congelis traduccions en constants de mòdul.
- Calcula els valors derivats durant la renderització i gestiona les accions als seus esdeveniments. Reserva els efectes per sincronitzar amb sistemes externs i neteja les subscripcions o recursos creats.
- Usa `useMemo` i `useCallback` només amb una justificació concreta, com una mesura de cost o una identitat estable necessària per una dependència o una API. Considera React Compiler quan estigui habilitat; no assumeixis que elimina tota necessitat de mesurar.
- Evita `as T` i `<T>valor`. Prefereix inferència, `satisfies`, discriminants o validadors que comprovin el valor real. No amaguis errors amb `as any` ni `as unknown as T`. `as const` és vàlid per preservar literals. Justifica qualsevol excepció imprescindible al límit amb una API externa.
- Defineix una única font de veritat per a cada dada i deriva'n els tipus quan sigui possible. Evita `any`, assercions injustificades i duplicar estat o definicions que poden divergir. Valida les dades externes als límits.
- Elimina codi, imports i dependències morts dins l'abast del canvi. No deixis alternatives comentades ni abstraccions sense ús.
- Comprova l'accessibilitat amb teclat, noms accessibles, focus i contrast, segons el canvi. Mesura el rendiment amb dades representatives abans i després d'una optimització; evita atribuir-hi millores sense evidència.
- Revisa el resultat de manera independent respecte de la implementació: contrasta els requisits, els estats i els casos límit, i executa les comprovacions pertinents disponibles. `standards check` i `standards audit` són opcions quan l'eina està disponible. Comunica les comprovacions fetes i les limitacions. No publiquis ni despleguis com a part d'aquesta revisió.
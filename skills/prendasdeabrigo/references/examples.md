# Exemples

Adapta els noms i components al sistema existent. Els fragments són il·lustratius.

## Mòbil, espaiat i semàntica

Malament: disposició rígida, valor arbitrari i control sense semàntica.

```tsx
<div className="flex w-[900px] gap-[17px]">
  <div onClick={save}>Desa</div>
</div>
```

Bé: disposició mòbil primer, tokens i botó natiu.

```tsx
<div className="flex flex-col gap-4 md:flex-row">
  <button type="button" onClick={save}>{t('actions.save')}</button>
</div>
```

Reutilitza els components del sistema, conservant el significat adequat:

```tsx
<H1>{t('articles.title')}</H1>
<Typography>{t('articles.description')}</Typography>
<Badge>{t('status.new')}</Badge>
```

## Dades i traduccions

Malament: el text traduït queda fixat quan es carrega el mòdul.

```tsx
const items = [{ src: '/imatge.webp', alt: t('image.alt') }];
```

Bé: les dades invariants són estàtiques i el text es tradueix a cada renderització.

```tsx
const items = [{ id: 'cover', src: '/imatge.webp', altKey: 'image.alt' }] as const;

function Gallery() {
  const { t } = useTranslation();
  return items.map((item) => (
    <img key={item.id} src={item.src} alt={t(item.altKey)} />
  ));
}
```

## Valors derivats i esdeveniments

Malament: duplica estat derivable i fa servir un efecte per respondre a una acció.

```tsx
const [fullName, setFullName] = useState('');
useEffect(() => setFullName(`${firstName} ${lastName}`), [firstName, lastName]);
useEffect(() => { if (submitted) save(); }, [submitted]);
```

Bé: deriva el valor i executa l'acció en l'esdeveniment.

```tsx
const fullName = `${firstName} ${lastName}`;
<button type="button" onClick={save}>{t('actions.save')}</button>
```

Un efecte sí que és apropiat per subscriure's a un sistema extern, amb la neteja corresponent.

## Tipus i memoització

Malament: duplica els valors permesos i memoïtza sense motiu.

```tsx
type Status = 'draft' | 'published';
const statuses = ['draft', 'published'];
const label = useMemo(() => status.toUpperCase(), [status]);
```

Bé: deriva el tipus de la mateixa font i calcula el valor senzillament.

```tsx
const statuses = ['draft', 'published'] as const;
type Status = (typeof statuses)[number];
const label = t(`status.${status}`);
```

Afegeix memoització quan una mesura o un contracte d'identitat estable la justifiqui, tenint en compte si React Compiler està habilitat.
## Consultes i formularis

Evita definir `queryKey` i `queryFn` dins de la vista. Comparteix les opcions amb el carregador de ruta quan calgui.

```tsx
// articles.queries.ts
export const articleOptions = (id: string) => queryOptions({
  queryKey: ['article', id],
  queryFn: ({ signal }) => getArticle(id, signal),
});
// Article.tsx
const article = useQuery(articleOptions(id));
```

No dupliquis en `useState` els valors que gestiona la llibreria del formulari. Per exemple, amb un esquema compartit:

```tsx
const {register, handleSubmit} = useForm({resolver: zodResolver(contactSchema)});
return <form onSubmit={handleSubmit(save)}>
  <label>{t('contact.email')}<input type="email" {...register('email')} /></label>
  <button type="submit">{t('actions.save')}</button>
</form>;
```

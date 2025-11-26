# Architecture Technique - Cloud Code

## Vue d'ensemble

Cloud Code est une application full-stack construite avec Next.js 15, utilisant une architecture moderne et scalable.

## Stack Technique

### Frontend
- **Next.js 15** : Framework React avec App Router
- **React 19** : Librairie UI
- **TypeScript** : Typage statique
- **TailwindCSS** : Framework CSS utility-first
- **ShadCN/UI** : Composants UI
- **Recharts** : Graphiques et visualisations
- **Leaflet** : Cartes interactives

### Backend
- **Supabase** : Backend-as-a-Service
  - PostgreSQL : Base de données relationnelle
  - PostGIS : Extension pour géolocalisation
  - Supabase Auth : Authentification JWT
  - Supabase Realtime : WebSocket temps réel
  - Supabase Storage : Stockage de fichiers

### IoT & Communication
- **MQTT** : Protocole de communication IoT
- **Mosquitto/EMQX** : Broker MQTT

## Architecture des Couches

\`\`\`
┌─────────────────────────────────────────┐
│          Next.js Frontend               │
│  ┌────────────┐  ┌──────────────────┐  │
│  │  Pages     │  │  Components      │  │
│  │  (App      │  │  (React)         │  │
│  │   Router)  │  │                  │  │
│  └────────────┘  └──────────────────┘  │
└─────────────────┬───────────────────────┘
                  │
                  ├─────────────────────┐
                  │                     │
       ┌──────────▼─────────┐   ┌──────▼─────────┐
       │  Supabase Client   │   │  MQTT Client   │
       │  (REST/WebSocket)  │   │                │
       └──────────┬─────────┘   └──────┬─────────┘
                  │                     │
       ┌──────────▼─────────┐   ┌──────▼─────────┐
       │  Supabase Backend  │   │  MQTT Broker   │
       │  - PostgreSQL      │   │  (Mosquitto)   │
       │  - Auth            │   │                │
       │  - Realtime        │   └────────────────┘
       │  - Storage         │            ▲
       └────────────────────┘            │
                                         │
                              ┌──────────┴─────────┐
                              │  IoT Devices       │
                              │  (Air Samplers)    │
                              └────────────────────┘
\`\`\`

## Structure des Dossiers

\`\`\`
cloud_code/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Routes authentification
│   ├── dashboard/         # Routes dashboard
│   ├── api/               # API Routes (optionnel)
│   ├── globals.css        # Styles globaux
│   ├── layout.tsx         # Layout racine
│   └── page.tsx           # Page d'accueil
│
├── components/            # Composants React
│   ├── auth/             # Authentification
│   ├── dashboard/        # Dashboard
│   ├── devices/          # Gestion appareils
│   ├── maps/             # Cartes
│   ├── charts/           # Graphiques
│   └── ui/               # Composants UI génériques
│
├── lib/                  # Librairies et utilitaires
│   ├── mqtt/            # Client MQTT
│   ├── supabase/        # Configuration Supabase
│   ├── types/           # Types TypeScript
│   ├── utils/           # Utilitaires
│   └── hooks/           # React Hooks
│
├── supabase/            # Configuration Supabase
│   ├── migrations/      # Migrations SQL
│   └── functions/       # Edge Functions (optionnel)
│
├── public/              # Assets statiques
├── docs/                # Documentation
└── tests/               # Tests (à venir)
\`\`\`

## Flux de Données

### 1. Authentification

\`\`\`
User → Login Form → Supabase Auth → JWT Token → Session
                                          ↓
                                    Profile Created
                                          ↓
                                    Redirect to Dashboard
\`\`\`

### 2. Données Temps Réel (MQTT)

\`\`\`
IoT Device → MQTT Publish → MQTT Broker → MQTT Subscribe → Next.js Client
                                  ↓
                            Supabase Insert
                                  ↓
                            PostgreSQL Database
                                  ↓
                            Supabase Realtime
                                  ↓
                            WebSocket Update
                                  ↓
                            Dashboard Update
\`\`\`

### 3. Lecture de Données

\`\`\`
User → Dashboard → Supabase Query → PostgreSQL
                        ↓
                   RLS Check (Row Level Security)
                        ↓
                   Data Filtered
                        ↓
                   Return to Client
                        ↓
                   Render Components
\`\`\`

## Sécurité

### Row Level Security (RLS)

Toutes les tables ont des politiques RLS activées :

\`\`\`sql
-- Exemple : devices
CREATE POLICY "Manufacturers can manage their devices"
ON devices FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM user_manufacturers
    WHERE user_manufacturers.manufacturer_id = devices.manufacturer_id
    AND user_manufacturers.user_id = auth.uid()
  )
);
\`\`\`

### Authentification

- JWT tokens générés par Supabase Auth
- Refresh tokens automatiques
- Session persistante avec cookies httpOnly

### MQTT

- Connexion TLS/SSL en production
- Authentification username/password
- Topics par device (isolation)

## Scalabilité

### Horizontal Scaling

- **Frontend** : Déployable sur CDN (Vercel)
- **Database** : PostgreSQL avec réplication (Supabase Pro)
- **MQTT** : Cluster EMQX pour high availability

### Caching

- Next.js ISR (Incremental Static Regeneration)
- Supabase Query Caching
- React Query pour state management client

### Performance

- **Code Splitting** : Automatique avec Next.js
- **Image Optimization** : next/image
- **Lazy Loading** : React.lazy pour composants lourds
- **Database Indexes** : Sur toutes les foreign keys

## Monitoring

### Logs

- Next.js : Console logs + Winston (à configurer)
- Supabase : Dashboard intégré
- MQTT : Logs broker

### Métriques

- **Frontend** : Vercel Analytics
- **Backend** : Supabase Dashboard
- **MQTT** : EMQX Dashboard

### Alertes

- Supabase Database Webhooks
- Email notifications
- Slack integration (à venir)

## Déploiement

### Environnements

1. **Development** : localhost:3000
2. **Staging** : staging.cloudcode.com (à configurer)
3. **Production** : cloudcode.com (à configurer)

### CI/CD

\`\`\`yaml
# .github/workflows/deploy.yml (exemple)
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm ci
      - run: npm run build
      - uses: vercel/action@v1
\`\`\`

## API Design

### REST Endpoints

La plupart des opérations passent par Supabase Client :

\`\`\`typescript
// Exemple : Récupérer les appareils
const { data, error } = await supabase
  .from('devices')
  .select('*, manufacturer:manufacturers(*)')
  .eq('status', 'active')
\`\`\`

### MQTT Topics

Convention de nommage :

\`\`\`
devices/{device_id}/data       # Données de mesure
devices/{device_id}/status     # Statut
devices/{device_id}/commands   # Commandes
devices/{device_id}/events     # Événements
devices/{device_id}/alerts     # Alertes
\`\`\`

### Realtime Subscriptions

\`\`\`typescript
// Exemple : S'abonner aux changements
supabase
  .channel('devices')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'devices' },
    (payload) => console.log(payload)
  )
  .subscribe()
\`\`\`

## Évolutions Futures

### Phase 2
- [ ] Tests unitaires (Jest)
- [ ] Tests E2E (Playwright)
- [ ] Storybook pour composants
- [ ] API publique (REST + GraphQL)

### Phase 3
- [ ] Application mobile (React Native)
- [ ] Notifications push
- [ ] Rapports PDF automatisés
- [ ] IA pour prédiction de pannes

### Phase 4
- [ ] Multi-tenancy avancé
- [ ] Marketplace de plugins
- [ ] White-label pour revendeurs
- [ ] Support multi-régions

## Ressources

- [Next.js Documentation](https://nextjs.org/docs)
- [Supabase Documentation](https://supabase.com/docs)
- [MQTT Protocol](https://mqtt.org/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

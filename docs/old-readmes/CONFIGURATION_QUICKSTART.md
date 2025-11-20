# Guide de démarrage rapide - Système de configuration

## Étapes de mise en place (5 minutes)

### 1. Appliquer les migrations SQL

Connectez-vous à votre base de données Supabase et exécutez :

```bash
# Via CLI Supabase
supabase db push

# Ou manuellement
psql -h db.xxx.supabase.co -U postgres -d postgres \
  -f supabase/migrations/008_device_configurations.sql \
  -f supabase/migrations/009_storage_device_configs.sql
```

**Via Supabase Dashboard** :
1. Allez sur SQL Editor
2. Collez le contenu de `008_device_configurations.sql`
3. Exécutez
4. Répétez pour `009_storage_device_configs.sql`

### 2. Vérifier la création du bucket

Allez sur **Storage** dans Supabase Dashboard :
- Un bucket `device-configs` doit être créé
- Paramètres : Privé, 50 MB max

Si absent, créez-le manuellement avec ces paramètres.

### 3. Premier modèle d'appareil

1. Connectez-vous en tant que fabricant
2. Allez sur **Configurations** (`/dashboard/manufacturer/configurations`)
3. Cliquez sur **"Nouveau modèle"**
4. Remplissez :
   ```
   Nom: AIRSAMPLER-3000
   Description: Appareil de prélèvement d'air portable
   Version matérielle: HW-1.0
   Firmware par défaut: 1.0.0
   ```
5. Cliquez **"Créer"**

### 4. Première configuration

1. Sélectionnez votre modèle dans l'onglet
2. Cliquez sur **"Nouvelle configuration"**
3. Uploadez votre fichier `.bin`
4. Remplissez :
   ```
   Version: 1.0.0
   Nom: Configuration initiale
   Description: Première version de production
   Changelog: - Configuration par défaut
   ☑ Version stable
   ```
5. Cliquez **"Uploader"**

### 5. Premier déploiement

1. Dans l'onglet de votre modèle, cliquez **"Déployer"**
2. Sélectionnez la version 1.0.0
3. Cochez les appareils cibles
4. Cliquez **"Déployer sur X appareil(s)"**

### 6. Vérifier le déploiement

Allez sur **Déploiements** (`/dashboard/manufacturer/deployments`)

Vous verrez :
- Statut en temps réel
- Progression : pending → sending → sent → acknowledged → applied
- Erreurs éventuelles

## Flux utilisateur fabricant

```
1. Créer modèle → 2. Upload config → 3. Déployer → 4. Monitorer
       ↓                    ↓                ↓            ↓
  "AIRSAMPLER"       "v1.0.0.bin"      Sur 10 appareils  ✅ Applied
```

## Structure des fichiers de configuration

Votre fichier `.bin` doit contenir :
- Paramètres de l'appareil
- Seuils d'alerte
- Configuration réseau
- Calibration

**Important** : L'appareil doit être capable de :
1. Recevoir le message MQTT
2. Télécharger le fichier depuis l'URL signée
3. Vérifier le hash SHA-256
4. Appliquer la configuration
5. Envoyer une réponse de confirmation

## Code minimal côté appareil (Python)

```python
import paho.mqtt.client as mqtt
import requests
import hashlib
import json

SERIAL_NUMBER = "AIR-001"
BROKER = "localhost"

def on_connect(client, userdata, flags, rc):
    print(f"Connected: {rc}")
    client.subscribe(f"v1/devices/{SERIAL_NUMBER}/config")

def on_message(client, userdata, message):
    data = json.loads(message.payload)
    print(f"Nouvelle config: {data['version']}")

    # Télécharger
    response = requests.get(data['file_url'])

    # Vérifier hash
    file_hash = hashlib.sha256(response.content).hexdigest()
    if file_hash != data['file_hash']:
        send_response(client, data['deployment_id'], 'failed',
                     'Hash invalide')
        return

    # Sauvegarder
    with open('/config.bin', 'wb') as f:
        f.write(response.content)

    # Appliquer (à implémenter selon votre appareil)
    apply_configuration('/config.bin')

    # Confirmer
    send_response(client, data['deployment_id'], 'applied')

def send_response(client, deployment_id, status, error=None):
    topic = f"v1/devices/{SERIAL_NUMBER}/config/response"
    payload = {
        'deployment_id': deployment_id,
        'status': status,
        'error': error
    }
    client.publish(topic, json.dumps(payload))

client = mqtt.Client()
client.on_connect = on_connect
client.on_message = on_message
client.connect(BROKER, 1883)
client.loop_forever()
```

## Navigation dans l'interface

### Fabricant

**Menu principal** :
```
Dashboard
├── Configurations        ← Gérer modèles et versions
├── Déploiements         ← Suivre les déploiements
├── Appareils            ← Liste des appareils
└── Accès                ← Gestion des accès
```

**Page Configurations** :
```
Modèles (tabs)
├── AIRSAMPLER-3000
│   ├── [Déployer] [Nouvelle configuration]
│   └── Tableau des versions
│       ├── v1.0.0 (Stable) [Télécharger]
│       └── v1.1.0 (Active) [Télécharger]
└── AIRSAMPLER-5000
    └── ...
```

## Versioning recommandé

Utilisez **Semantic Versioning** :

```
MAJOR.MINOR.PATCH

1.0.0 → Première version stable
1.0.1 → Correction bug (compatible)
1.1.0 → Nouvelle fonctionnalité (compatible)
2.0.0 → Changement incompatible
```

**Exemples** :
- `1.0.0` : Version initiale production
- `1.0.1` : Fix calibration température
- `1.1.0` : Ajout capteur CO2
- `2.0.0` : Nouveau format configuration (breaking change)

## Bonnes pratiques

### ✅ À faire

1. **Tester localement** : Validez la config sur un appareil de test
2. **Marquer comme stable** : Seulement les versions testées
3. **Remplir le changelog** : Décrivez les changements
4. **Déployer progressivement** : Commencez par quelques appareils
5. **Monitorer** : Vérifiez les statuts de déploiement

### ❌ À éviter

1. Ne pas sauter de versions (1.0.0 → 1.0.1, pas 1.0.0 → 1.5.0)
2. Ne pas déployer en masse sans test
3. Ne pas utiliser `is_stable` pour des versions beta
4. Ne pas uploader de fichiers > 50 MB
5. Ne pas oublier de remplir le changelog

## Dépannage rapide

### Le fichier ne s'upload pas

```
Erreur: "Fichier trop volumineux"
→ Vérifiez taille < 50 MB

Erreur: "Version existe déjà"
→ Incrémentez la version

Erreur: "Version invalide"
→ Utilisez format X.Y.Z (ex: 1.0.0)
```

### Le déploiement reste "pending"

```
1. Vérifiez que l'appareil est en ligne
2. Vérifiez la connexion MQTT broker
3. Consultez les logs du broker MQTT
4. Vérifiez que l'appareil écoute le bon topic
```

### L'appareil ne télécharge pas

```
1. URL signée expirée (1h max)
   → Relancez le déploiement

2. Appareil n'a pas accès internet
   → Vérifiez réseau

3. Certificats SSL invalides
   → Mettez à jour les certificats appareil
```

## Prochaines étapes

1. **Créez vos premiers modèles**
2. **Uploadez vos configurations**
3. **Testez sur un appareil**
4. **Déployez progressivement**
5. **Consultez l'historique**

Pour plus de détails : [CONFIGURATION_SYSTEM.md](./CONFIGURATION_SYSTEM.md)

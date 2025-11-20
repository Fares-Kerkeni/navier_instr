# 🚀 Guide de Démarrage Rapide - CloudCode MQTT

## Démarrage en 2 étapes

### Étape 1 : Démarrer CloudCode (tout en un)

```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

✅ Cette commande démarre automatiquement :
- Mosquitto MQTT Broker (port 1883)
- Script Python (authentification & auto-provisioning)
- Next.js (http://localhost:3000)

### Étape 2 : Tester avec un appareil simulé

Dans un nouveau terminal :

```bash
cd /Users/fareskerkeni/Desktop/claude_code/mqtt-broker
python3 test_device.py
```

## 🎯 Ce qui se passe automatiquement

1. **L'appareil "test" se connecte** via MQTT
2. **Le broker détecte** que l'appareil n'existe pas
3. **Auto-provisioning** : L'appareil est créé automatiquement dans la base
4. **Télémétrie** : Les données de l'appareil sont enregistrées
5. **Dashboard** : L'appareil apparaît dans CloudCode

## 🔍 Vérifier que ça fonctionne

1. Ouvrez http://localhost:3000
2. Allez dans **Appareils** → **Liste des appareils**
3. L'appareil **"test"** devrait apparaître avec le statut 🟢 **Online**
4. Cliquez dessus pour voir les données en temps réel

## 📊 Logs à surveiller

### Terminal 1 (npm run dev)

Vous devriez voir :
```
✅ Broker MQTT Legend'AIR initialisé
📊 Supabase: Connecté
📡 En écoute sur les topics MQTT...

📨 Message MQTT reçu
   Topic: v1/devices/test/connect
⚠️  Appareil test inconnu - Provisionnement automatique...
✅ Appareil test créé avec ID: xxxxxxxx
🟢 Appareil test connecté

📊 Télémétrie reçue de test
   Temperature: 22.5°C
   Humidity: 55.0%
   AQI: 42
```

### Terminal 2 (test_device.py)

Vous devriez voir :
```
✅ Connecté au broker MQTT
🎉 APPAREIL AUTHENTIFIÉ !
   Device ID: xxxxxxxx
📤 ENVOI TÉLÉMÉTRIE #1
✅ Télémétrie envoyée
```

## 🛑 Arrêter le système

Appuyez sur `Ctrl+C` dans le terminal où `npm run dev` tourne.

Tout s'arrête automatiquement :
- Mosquitto
- Script Python
- Next.js

## 🐛 Problèmes courants

### Le port 1883 est déjà utilisé

```bash
# Trouver le processus
lsof -i :1883

# Tuer le processus
kill -9 <PID>
```

### L'appareil ne se connecte pas

Vérifiez que `npm run dev` affiche :
```
📡 En écoute sur les topics MQTT...
```

Si ce n'est pas le cas, vérifiez :
1. Les credentials Supabase dans `.env.local`
2. Les credentials dans `mqtt-broker/.env`

### L'appareil n'apparaît pas dans CloudCode

1. Actualisez la page (F5)
2. Vérifiez les logs du terminal 1
3. Vérifiez que le script Python affiche "✅ Appareil test créé"

## 📝 Fichiers de configuration

### `.env.local` (racine du projet)
```env
NEXT_PUBLIC_SUPABASE_URL=https://lznwvypndjuadkwgucde.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
MQTT_BROKER_URL=mqtt://localhost:1883
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### `mqtt-broker/.env`
```env
NEXT_PUBLIC_SUPABASE_URL=https://lznwvypndjuadkwgucde.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
```

### `mqtt-broker/mosquitto.conf`
```conf
listener 1883
allow_anonymous true
```

## 🔄 Prochaines étapes

1. ✅ Tester avec l'appareil "test"
2. ✅ Vérifier l'auto-provisioning
3. ⏳ Configurer un vrai appareil Legend'AIR
4. ⏳ Activer la sécurité (TLS + authentification)

## 📚 Documentation complète

- [MQTT_SETUP.md](MQTT_SETUP.md) - Guide complet d'installation
- [README.md](README.md) - Architecture et fonctionnement détaillé
- [DEVICE_CONFIGURATION.md](DEVICE_CONFIGURATION.md) - Configuration des vrais appareils
- [TEST_AUTO_PROVISIONING.md](TEST_AUTO_PROVISIONING.md) - Tests détaillés

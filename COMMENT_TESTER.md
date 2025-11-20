# 🚀 Comment Tester le Système de Configuration

## ⚡ Version Ultra-Rapide (2 terminaux)

### Terminal 1 - Démarrer le serveur
```bash
cd /Users/fareskerkeni/Desktop/claude_code
npm run dev
```

Attendez de voir: `✓ Ready in X.Xs`

### Terminal 2 - Démarrer le simulateur d'appareil TEST
```bash
cd /Users/fareskerkeni/Desktop/claude_code
./test-config.sh TEST
```

OU:

```bash
node scripts/test-config-deployment.js TEST
```

### Dans le navigateur
1. Allez sur: http://localhost:3000/dashboard/manufacturer/configurations/assign
2. Sélectionnez votre modèle
3. Uploadez une config .bin
4. Déployez vers l'appareil TEST
5. Observez les logs dans Terminal 2!

---

## 📋 Checklist Complète

### ✅ Prérequis
- [ ] Serveur démarré (`npm run dev`)
- [ ] Appareil TEST existe dans la base de données
- [ ] Fichier .bin de test créé
- [ ] Simulateur d'appareil lancé

### ✅ Étape 1: Upload de configuration
- [ ] Aller sur la page Configurations
- [ ] Cliquer sur "Upload nouvelle version"
- [ ] Remplir: version, nom, description
- [ ] Uploader le fichier .bin
- [ ] Vérifier que la version apparaît dans la liste

### ✅ Étape 2: Déploiement
- [ ] Aller sur la page "Assigner configurations"
- [ ] Sélectionner le modèle
- [ ] Sélectionner la version
- [ ] Cocher l'appareil TEST
- [ ] Cliquer "Déployer"

### ✅ Étape 3: Vérification
- [ ] Logs du simulateur montrent la réception
- [ ] Logs montrent le téléchargement
- [ ] Logs montrent l'application réussie
- [ ] Fichier présent dans `downloaded-configs/`
- [ ] Page Déploiements montre statut "Applied" ✅
- [ ] Page Vue des appareils montre la config assignée

---

## 🎯 Résumé du Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Web UI     │────>│  API Route   │────>│ MQTT Broker  │
│  (Upload)    │     │  (Deploy)    │     │ (port 1883)  │
└──────────────┘     └──────────────┘     └──────┬───────┘
                                                  │
                                                  v
                     ┌──────────────────────────────────┐
                     │   Appareil TEST (Simulateur)    │
                     │  1. Reçoit notification MQTT    │
                     │  2. Télécharge fichier .bin      │
                     │  3. Applique configuration       │
                     │  4. Envoie confirmation          │
                     └──────────────────────────────────┘
                                  │
                                  v
                     ┌──────────────────────────────────┐
                     │      Base de données             │
                     │  - device_deployments: applied   │
                     │  - devices: config_version_id    │
                     └──────────────────────────────────┘
```

---

## 📁 Fichiers Créés pour le Test

| Fichier | Description |
|---------|-------------|
| `scripts/test-config-deployment.js` | Simulateur d'appareil complet |
| `test-config.sh` | Script de lancement rapide |
| `TEST_CONFIG_AVEC_APPAREIL_TEST.md` | Guide détaillé avec troubleshooting |
| `COMMENT_TESTER.md` | Ce fichier (aide-mémoire) |
| `downloaded-configs/` | Dossier où les configs sont téléchargées |

---

## 🔥 Commandes Rapides

### Créer un fichier de test .bin
```bash
echo "Config v1.0 - Test $(date)" > test-v1.bin
```

### Voir les fichiers téléchargés
```bash
ls -lh downloaded-configs/
```

### Vérifier le broker MQTT
```bash
lsof -i :1883
```

### Voir les déploiements dans la DB
```sql
SELECT
  d.serial_number,
  dcv.version,
  dd.status,
  dd.deployed_at,
  dd.applied_at
FROM device_deployments dd
JOIN devices d ON dd.device_id = d.id
JOIN device_config_versions dcv ON dd.config_version_id = dcv.id
WHERE d.serial_number = 'TEST'
ORDER BY dd.deployed_at DESC;
```

---

## 🐛 Problèmes Fréquents

### Le simulateur ne se connecte pas
```bash
# Vérifier que le broker tourne
lsof -i :1883

# Si rien: redémarrer npm run dev
```

### L'appareil TEST n'existe pas
```sql
-- Créer l'appareil dans Supabase
INSERT INTO devices (serial_number, model, name, manufacturer_id)
VALUES ('TEST', 'VOTRE_MODELE', 'Test Device', 'VOTRE_MANUFACTURER_ID');
```

### Téléchargement échoue (404)
- L'URL signée expire après 1h
- Re-déployez la configuration

### Statut reste "pending"
- Vérifiez que le simulateur envoie bien la réponse "applied"
- Vérifiez les logs du serveur pour voir si la réponse est reçue

---

## 📖 Documentation Complète

Pour plus de détails, consultez:
- [TEST_CONFIG_AVEC_APPAREIL_TEST.md](TEST_CONFIG_AVEC_APPAREIL_TEST.md) - Guide complet
- [TEST_GUIDE.md](TEST_GUIDE.md) - Guide original
- [mqtt-broker/QUICK_START.md](mqtt-broker/QUICK_START.md) - Setup MQTT général

---

## 🎉 Après le test réussi

Quand tout fonctionne:

1. ✅ Testez avec plusieurs appareils
2. ✅ Testez le déploiement de masse
3. ✅ Implémentez dans un vrai device IoT
4. ✅ Ajoutez la vérification du hash SHA-256
5. ✅ Activez TLS/SSL pour la production

---

**Bon test!** 🚀

Si vous avez des questions, tout est documenté dans [TEST_CONFIG_AVEC_APPAREIL_TEST.md](TEST_CONFIG_AVEC_APPAREIL_TEST.md)

#!/bin/bash

# Script de test rapide pour le déploiement de configuration
# Usage: ./test-config.sh [SERIAL_NUMBER]

SERIAL_NUMBER=${1:-TEST}

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Test de Déploiement de Configuration MQTT               ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "📱 Appareil: $SERIAL_NUMBER"
echo ""
echo "Vérifications préalables:"
echo ""

# Vérifier que Node.js est installé
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    exit 1
fi
echo "✅ Node.js: $(node --version)"

# Vérifier que le package mqtt est installé
if [ ! -d "node_modules/mqtt" ]; then
    echo "⚠️  Package MQTT non installé"
    echo "📦 Installation en cours..."
    npm install mqtt
    if [ $? -eq 0 ]; then
        echo "✅ Package MQTT installé"
    else
        echo "❌ Échec de l'installation"
        exit 1
    fi
else
    echo "✅ Package MQTT installé"
fi

# Vérifier que le broker MQTT est accessible
echo ""
echo "🔍 Vérification du broker MQTT..."
if lsof -Pi :1883 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "✅ Broker MQTT actif sur port 1883"
else
    echo "⚠️  Broker MQTT non détecté sur port 1883"
    echo ""
    echo "💡 Assurez-vous que le serveur est démarré:"
    echo "   npm run dev"
    echo ""
    read -p "Voulez-vous continuer quand même? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Créer le dossier de téléchargement
mkdir -p downloaded-configs

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Démarrage du simulateur d'appareil                      ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Pour tester le déploiement:"
echo "  1. Connectez-vous à http://localhost:3000"
echo "  2. Allez dans: Configurations → Assigner"
echo "  3. Déployez une config vers l'appareil $SERIAL_NUMBER"
echo ""
echo "Appuyez sur Ctrl+C pour arrêter"
echo ""

# Démarrer le simulateur
node scripts/test-config-deployment.js "$SERIAL_NUMBER"

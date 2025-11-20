#!/bin/bash

# Script pour démarrer Mosquitto MQTT Broker
# Ce script démarre le broker MQTT sur le port 1883

echo "=============================================="
echo "🦟 Démarrage de Mosquitto MQTT Broker"
echo "=============================================="
echo ""

# Vérifier si Mosquitto est installé
if ! command -v mosquitto &> /dev/null; then
    echo "❌ Mosquitto n'est pas installé"
    echo ""
    echo "💡 Installez Mosquitto avec:"
    echo "   brew install mosquitto"
    echo ""
    exit 1
fi

echo "✅ Mosquitto trouvé: $(which mosquitto)"
echo "📍 Version: $(mosquitto -h 2>&1 | head -1)"
echo ""

# Créer un fichier de configuration simple si nécessaire
CONFIG_FILE="/tmp/mosquitto_cloudcode.conf"

cat > "$CONFIG_FILE" << EOF
# Configuration Mosquitto pour CloudCode
listener 1883
allow_anonymous true
EOF

echo "📝 Configuration créée: $CONFIG_FILE"
echo "🔌 Port: 1883"
echo "🔓 Authentification: Désactivée (développement)"
echo ""
echo "🚀 Démarrage du broker MQTT..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Démarrer Mosquitto
mosquitto -c "$CONFIG_FILE" -v

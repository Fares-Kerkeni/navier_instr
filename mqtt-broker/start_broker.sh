#!/bin/bash

# Script de démarrage du broker MQTT Legend'AIR
# Usage: ./start_broker.sh

echo "=========================================="
echo "🚀 Broker MQTT Legend'AIR"
echo "=========================================="
echo ""

# Vérifier si .env existe
if [ ! -f ".env" ]; then
    echo "❌ Fichier .env non trouvé !"
    echo ""
    echo "💡 Créez un fichier .env à partir de .env.example :"
    echo "   cp .env.example .env"
    echo ""
    echo "Puis éditez-le avec vos credentials Supabase."
    exit 1
fi

# Charger les variables d'environnement
export $(cat .env | grep -v '^#' | xargs)

# Vérifier que les variables sont définies
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Variables d'environnement manquantes dans .env"
    echo ""
    echo "Assurez-vous que .env contient :"
    echo "  - NEXT_PUBLIC_SUPABASE_URL"
    echo "  - SUPABASE_SERVICE_ROLE_KEY"
    exit 1
fi

echo "✅ Configuration Supabase chargée"
echo "   URL: $NEXT_PUBLIC_SUPABASE_URL"
echo ""

# Vérifier si Python et les dépendances sont installées
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 n'est pas installé"
    exit 1
fi

# Vérifier si paho-mqtt est installé
if ! python3 -c "import paho.mqtt.client" 2>/dev/null; then
    echo "⚠️  Module paho-mqtt non trouvé. Installation..."
    pip3 install -r requirements.txt
    echo "✅ Dépendances installées"
    echo ""
fi

# Lancer le broker
echo "🚀 Démarrage du broker..."
echo ""
python3 broker.py

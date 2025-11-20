#!/usr/bin/env python3
"""
Simulateur d'appareil Legend'AIR
Simule un appareil IoT qui envoie de la télémétrie en temps réel
"""

import json
import time
import random
import uuid
from datetime import datetime
from typing import Dict, Any

class LegendAirSimulator:
    def __init__(self, device_id: str, serial_number: str):
        self.device_id = device_id
        self.serial_number = serial_number
        self.is_running = False

        # Paramètres de simulation
        self.temperature = 22.0  # °C
        self.humidity = 45.0  # %
        self.pressure = 1013.25  # hPa
        self.flow_rate = 28.3  # L/min
        self.battery_level = 100.0  # %
        self.latitude = 48.8566  # Paris
        self.longitude = 2.3522

        # Limites pour génération d'alertes
        self.limits = {
            'temperature': {'min': 15.0, 'max': 30.0},
            'humidity': {'min': 30.0, 'max': 70.0},
            'pressure': {'min': 980.0, 'max': 1050.0},
            'flow_rate': {'min': 10.0, 'max': 100.0},
            'battery': {'min': 20.0}
        }

    def generate_telemetry(self) -> Dict[str, Any]:
        """Génère des données de télémétrie réalistes"""

        # Variation naturelle des valeurs
        self.temperature += random.uniform(-0.5, 0.5)
        self.humidity += random.uniform(-2, 2)
        self.pressure += random.uniform(-1, 1)
        self.flow_rate += random.uniform(-2, 2)
        self.battery_level = max(0, self.battery_level - random.uniform(0, 0.1))

        # Petites variations GPS (mouvement réaliste)
        self.latitude += random.uniform(-0.0001, 0.0001)
        self.longitude += random.uniform(-0.0001, 0.0001)

        # Contraindre les valeurs dans des plages réalistes
        self.temperature = max(10, min(35, self.temperature))
        self.humidity = max(20, min(90, self.humidity))
        self.pressure = max(950, min(1080, self.pressure))
        self.flow_rate = max(0, min(120, self.flow_rate))

        return {
            'ts': int(time.time() * 1000),  # Timestamp en millisecondes
            'temperature': round(self.temperature, 2),
            'humidity': round(self.humidity, 2),
            'pressure': round(self.pressure, 2),
            'flow_rate': round(self.flow_rate, 2),
            'battery_level': round(self.battery_level, 2),
            'latitude': round(self.latitude, 7),
            'longitude': round(self.longitude, 7),
            'air_quality_index': random.randint(0, 500),
            'particle_count': random.randint(0, 10000),
            'device_id': self.device_id
        }

    def check_alerts(self, telemetry: Dict[str, Any]) -> list:
        """Vérifie si des alertes doivent être générées"""
        alerts = []

        # Température
        if telemetry['temperature'] > self.limits['temperature']['max']:
            alerts.append({
                'type': 't-h',  # temperature-high
                'severity': 'crt',
                'message': f"Température élevée: {telemetry['temperature']}°C"
            })
        elif telemetry['temperature'] < self.limits['temperature']['min']:
            alerts.append({
                'type': 't-l',  # temperature-low
                'severity': 'n-crt',
                'message': f"Température basse: {telemetry['temperature']}°C"
            })

        # Humidité
        if telemetry['humidity'] > self.limits['humidity']['max']:
            alerts.append({
                'type': 'h-h',  # humidity-high
                'severity': 'n-crt',
                'message': f"Humidité élevée: {telemetry['humidity']}%"
            })
        elif telemetry['humidity'] < self.limits['humidity']['min']:
            alerts.append({
                'type': 'h-l',  # humidity-low
                'severity': 'n-crt',
                'message': f"Humidité basse: {telemetry['humidity']}%"
            })

        # Batterie
        if telemetry['battery_level'] < self.limits['battery']['min']:
            alerts.append({
                'type': 'lb',  # low-battery
                'severity': 'crt',
                'message': f"Batterie faible: {telemetry['battery_level']}%"
            })

        # Débit
        if telemetry['flow_rate'] < self.limits['flow_rate']['min']:
            alerts.append({
                'type': 'f-l',  # flow-low
                'severity': 'crt',
                'message': f"Débit faible: {telemetry['flow_rate']} L/min"
            })

        return alerts

    def generate_compact_telemetry(self, telemetry: Dict[str, Any]) -> Dict[str, Any]:
        """Génère une télémétrie au format compact (clés courtes)"""
        return {
            'ts': telemetry['ts'],
            'tmp': telemetry['temperature'],
            'hum': telemetry['humidity'],
            'prs': telemetry['pressure'],
            'flw': telemetry['flow_rate'],
            'bat': telemetry['battery_level'],
            'lat': telemetry['latitude'],
            'lon': telemetry['longitude'],
            'aqi': telemetry['air_quality_index'],
            'pct': telemetry['particle_count']
        }

    def print_telemetry(self, telemetry: Dict[str, Any], alerts: list):
        """Affiche la télémétrie de manière lisible"""
        timestamp = datetime.fromtimestamp(telemetry['ts'] / 1000)

        print(f"\n{'='*60}")
        print(f"🔹 Appareil: {self.serial_number}")
        print(f"🕐 Timestamp: {timestamp.strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}")
        print(f"🌡️  Température: {telemetry['temperature']:.2f}°C")
        print(f"💧 Humidité: {telemetry['humidity']:.2f}%")
        print(f"🌪️  Pression: {telemetry['pressure']:.2f} hPa")
        print(f"💨 Débit d'air: {telemetry['flow_rate']:.2f} L/min")
        print(f"🔋 Batterie: {telemetry['battery_level']:.2f}%")
        print(f"📍 Position: {telemetry['latitude']:.6f}, {telemetry['longitude']:.6f}")
        print(f"🌫️  Qualité de l'air (AQI): {telemetry['air_quality_index']}")
        print(f"⚫ Particules: {telemetry['particle_count']}")

        if alerts:
            print(f"\n⚠️  ALERTES ({len(alerts)}):")
            for alert in alerts:
                severity_icon = "🔴" if alert['severity'] == 'crt' else "🟡"
                print(f"   {severity_icon} [{alert['type']}] {alert['message']}")
        else:
            print(f"\n✅ Aucune alerte")

        print(f"{'='*60}\n")

    def generate_sql_inserts(self, telemetry: Dict[str, Any], alerts: list) -> str:
        """Génère les commandes SQL pour insérer les données"""
        sql = []

        # Insert télémétrie
        sql.append(f"""
-- Télémétrie pour {self.serial_number}
INSERT INTO device_telemetry (
    device_id, ts, temperature, humidity, pressure, flow_rate,
    battery_level, latitude, longitude, air_quality_index, particle_count
) VALUES (
    '{self.device_id}',
    {telemetry['ts']},
    {telemetry['temperature']},
    {telemetry['humidity']},
    {telemetry['pressure']},
    {telemetry['flow_rate']},
    {telemetry['battery_level']},
    {telemetry['latitude']},
    {telemetry['longitude']},
    {telemetry['air_quality_index']},
    {telemetry['particle_count']}
);
""")

        # Insert alertes
        for alert in alerts:
            alert_id = str(uuid.uuid4())
            sql.append(f"""
-- Alerte {alert['type']} pour {self.serial_number}
INSERT INTO device_alerts (
    id, device_id, alert_type, severity, message,
    is_acknowledged, created_at
) VALUES (
    '{alert_id}',
    '{self.device_id}',
    '{alert['type']}',
    '{alert['severity']}',
    '{alert['message']}',
    FALSE,
    to_timestamp({telemetry['ts']} / 1000)
);
""")

        # Update device status
        sql.append(f"""
-- Mise à jour du statut de l'appareil
UPDATE devices SET
    status = 'online',
    last_seen = to_timestamp({telemetry['ts']} / 1000),
    location = ST_SetSRID(ST_MakePoint({telemetry['longitude']}, {telemetry['latitude']}), 4326),
    updated_at = NOW()
WHERE id = '{self.device_id}';
""")

        return '\n'.join(sql)

    def run_simulation(self, interval: int = 5, duration: int = None):
        """
        Lance la simulation

        Args:
            interval: Intervalle entre chaque envoi en secondes (défaut: 5)
            duration: Durée totale de la simulation en secondes (None = infini)
        """
        self.is_running = True
        start_time = time.time()
        iteration = 0

        print(f"\n🚀 Démarrage du simulateur Legend'AIR")
        print(f"📱 Appareil: {self.serial_number} ({self.device_id})")
        print(f"⏱️  Intervalle: {interval}s")
        print(f"⏳ Durée: {'∞' if duration is None else f'{duration}s'}")
        print(f"\nAppuyez sur Ctrl+C pour arrêter\n")

        try:
            while self.is_running:
                # Vérifier la durée
                if duration and (time.time() - start_time) >= duration:
                    break

                iteration += 1

                # Générer télémétrie
                telemetry = self.generate_telemetry()

                # Vérifier alertes
                alerts = self.check_alerts(telemetry)

                # Afficher
                self.print_telemetry(telemetry, alerts)

                # Générer SQL (optionnel - pour import manuel)
                if iteration == 1:  # Premier envoi
                    sql = self.generate_sql_inserts(telemetry, alerts)
                    with open(f'/Users/fareskerkeni/Desktop/claude_code/simulator/telemetry_{self.serial_number}.sql', 'w') as f:
                        f.write(sql)
                    print(f"📝 SQL sauvegardé: telemetry_{self.serial_number}.sql")

                # Attendre
                time.sleep(interval)

        except KeyboardInterrupt:
            print(f"\n\n⏹️  Simulation arrêtée après {iteration} itérations")
            self.is_running = False


def main():
    """Point d'entrée principal"""
    import sys

    # Configuration par défaut - Utilise un appareil existant
    device_id = '6b5d6c30-9ab8-11f0-916d-9d77806122a7'  # LGD_250031
    serial_number = 'LGD_250031'

    # Paramètres de simulation
    interval = 5  # secondes entre chaque envoi
    duration = None  # None = infini

    # Permettre de passer le serial number en argument
    if len(sys.argv) > 1:
        serial_number = sys.argv[1]
        print(f"📱 Utilisation du serial number: {serial_number}")

    # Créer et lancer le simulateur
    simulator = LegendAirSimulator(device_id, serial_number)
    simulator.run_simulation(interval=interval, duration=duration)


if __name__ == '__main__':
    main()

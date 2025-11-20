#!/usr/bin/env python3
import re

# Lire le fichier ThingsBoard backup
with open('/Users/fareskerkeni/Desktop/claude_code/thingsboard_backup.sql', 'r') as f:
    content = f.read()

# Trouver la section COPY public.device
match = re.search(r'COPY public\.device \([^)]+\) FROM stdin;(.*?)\n\\\.', content, re.DOTALL)
if not match:
    print("Section device not found!")
    exit(1)

device_data = match.group(1).strip()
lines = device_data.split('\n')

# Parser les lignes
devices = []
for line in lines:
    if not line.strip() or line.startswith('--'):
        continue

    parts = line.split('\t')
    if len(parts) < 14:
        continue

    device = {
        'id': parts[0],
        'created_time': parts[1],
        'additional_info': parts[2],
        'customer_id': parts[3],
        'device_profile_id': parts[4],
        'device_data': parts[5],
        'type': parts[6],
        'name': parts[7],
        'label': parts[8] if parts[8] != '\\N' else None,
        'tenant_id': parts[9],
        'firmware_id': parts[10] if parts[10] != '\\N' else None,
        'software_id': parts[11] if parts[11] != '\\N' else None,
        'external_id': parts[12] if parts[12] != '\\N' else None,
        'version': parts[13]
    }

    # Filtrer seulement les Legend'AIR
    if 'Legend\'AIR' in device['type']:
        devices.append(device)

print(f"Found {len(devices)} Legend'AIR devices")

# Générer le SQL
manufacturer_id = 'dc11d359-fb08-49c2-8e18-a023ac55ba63'

sql_output = """-- Import COMPLET des appareils Legend'AIR depuis ThingsBoard
-- Manufacturer ID: dc11d359-fb08-49c2-8e18-a023ac55ba63 (CloudCode Manufacturer)
-- Tous les appareils sont NON ASSIGNÉS (laboratory_id = NULL)

-- ==========================================
-- Créer le profil d'appareil Legend'AIR
-- ==========================================

INSERT INTO device_profiles (
    id,
    name,
    type,
    description,
    is_default,
    transport_type,
    profile_data,
    created_at
) VALUES (
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'Legend''AIR V1.0',
    'SAMPLING_DEVICE',
    'Profil pour appareils Legend''AIR V1.0 d''échantillonnage d''air conforme NF X 43-050',
    FALSE,
    'MQTT',
    '{
        "configuration": {
            "type": "DEFAULT",
            "transportConfiguration": {
                "type": "MQTT",
                "deviceAttributesTopic": "v1/devices/me/attributes",
                "deviceTelemetryTopic": "v1/devices/me/telemetry"
            }
        }
    }'::jsonb,
    NOW()
) ON CONFLICT (name) DO NOTHING;

-- ==========================================
-- Importer TOUS les appareils Legend'AIR
-- ==========================================

"""

for i, device in enumerate(devices, 1):
    # Extraire le serial number du name
    serial = device['name'].replace("'", "''")
    label = device['label'].replace("'", "''") if device['label'] else 'NULL'
    label_sql = f"'{label}'" if device['label'] else 'NULL'

    # Nettoyer additional_info
    additional_info = device['additional_info'].replace("'", "''")
    device_data = device['device_data'].replace("'", "''")

    sql_output += f"""
-- Device {i}/{len(devices)}: {serial}
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    label,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '{device['id']}',
    '{serial}',
    '{serial}',
    '{manufacturer_id}',
    NULL,
    'Legend''AIR V1.0',
    '{device['type'].replace("'", "''")}',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    {label_sql},
    'offline',
    '{device_data}'::jsonb,
    '{additional_info}'::jsonb,
    to_timestamp({device['created_time']} / 1000)
) ON CONFLICT (serial_number) DO UPDATE SET
    name = EXCLUDED.name,
    label = EXCLUDED.label,
    updated_at = NOW();
"""

sql_output += """
-- ==========================================
-- Vérification finale
-- ==========================================

SELECT
    COUNT(*) as total_devices,
    COUNT(*) FILTER (WHERE laboratory_id IS NULL) as unassigned_devices,
    COUNT(*) FILTER (WHERE laboratory_id IS NOT NULL) as assigned_devices
FROM devices
WHERE manufacturer_id = 'dc11d359-fb08-49c2-8e18-a023ac55ba63';
"""

# Écrire le fichier SQL
with open('/Users/fareskerkeni/Desktop/claude_code/import_ALL_legendair_devices.sql', 'w') as f:
    f.write(sql_output)

print(f"✅ SQL file generated: import_ALL_legendair_devices.sql")
print(f"✅ Total devices to import: {len(devices)}")

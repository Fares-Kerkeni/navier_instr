-- Import des appareils Legend'AIR depuis ThingsBoard
-- Les appareils sont créés avec manufacturer_id et laboratory_id = NULL (non assignés)

-- ==========================================
-- 1. Créer le fabricant Legend'AIR
-- ==========================================

INSERT INTO manufacturers (
    id,
    name,
    description,
    contact_email,
    contact_phone,
    website,
    created_at
) VALUES (
    '90193fe0-495f-11f0-9fd5-85b83057b364', -- Même ID que dans ThingsBoard
    'Legend''AIR',
    'Fabricant d''appareils d''échantillonnage d''air conforme NF X 43-050',
    'contact@legendair.fr',
    '+33 1 23 45 67 89',
    'https://legendair.fr',
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    updated_at = NOW();

-- ==========================================
-- 2. Créer le profil d'appareil Legend'AIR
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
    '17f51620-4d91-11f0-aeec-095812dd7e78', -- ID du device_profile ThingsBoard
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
        },
        "provisioning": {
            "type": "DISABLED"
        }
    }'::jsonb,
    NOW()
) ON CONFLICT (name) DO NOTHING;

-- ==========================================
-- 3. Importer les appareils Legend'AIR
-- ==========================================

-- LGD_250031 (LGD_021)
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
    '6b5d6c30-9ab8-11f0-916d-9d77806122a7',
    'LGD_250031',
    'LGD_250031',
    '90193fe0-495f-11f0-9fd5-85b83057b364', -- Legend'AIR manufacturer
    NULL, -- Non assigné
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_021',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758877731443 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250121 (PM-438)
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
    'e7ee0c20-ba46-11f0-916d-9d77806122a7',
    'LGD_250121',
    'LGD_250121',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-438',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1762347415010 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- Ankit Test Device
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    '8707ef00-58be-11f0-aeec-095812dd7e78',
    'ANKIT_TEST',
    'Ankit Test Device',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1751623578096 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250029 (LGD_019)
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
    '9d8377c0-9af1-11f0-916d-9d77806122a7',
    'LGD_250029',
    'LGD_250029',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_019',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758902296892 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250021 (LGD_011)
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
    '46f0b2b0-9aab-11f0-916d-9d77806122a7',
    'LGD_250021',
    'LGD_250021',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_011',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758872086875 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250022 (LGD_012)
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
    '9a314ce0-9aac-11f0-916d-9d77806122a7',
    'LGD_250022',
    'LGD_250022',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'LGD_012',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1758872656046 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250089 (PM-417)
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
    '809472c0-9157-11f0-916d-9d77806122a7',
    'LGD_250089',
    'LGD_250089',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-417',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1757846545388 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250003 (PM-538)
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
    '6c790d90-630e-11f0-aeec-095812dd7e78',
    'LGD_250003',
    'LGD_250003',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-538',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1752757404905 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250040 (Label_029)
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
    '35ddad80-8998-11f0-916d-9d77806122a7',
    'LGD_250040',
    'LGD_250040',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'Label_029',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1756994728024 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250116 (PM-501)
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
    'ee8befa0-af53-11f0-916d-9d77806122a7',
    'LGD_250116',
    'LGD_250116',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-501',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761143546778 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250080 (PM-515)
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
    'ca3d0d80-ae79-11f0-916d-9d77806122a7',
    'LGD_250080',
    'LGD_250080',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-515',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761049855576 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_Test
INSERT INTO devices (
    id,
    serial_number,
    name,
    manufacturer_id,
    laboratory_id,
    model,
    type,
    device_profile_id,
    status,
    device_data,
    additional_info,
    created_at
) VALUES (
    'd4a9fd50-623e-11f0-aeec-095812dd7e78',
    'LGD_TEST',
    'LGD_Test',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":"testing purpose"}'::jsonb,
    to_timestamp(1752668244389 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- LGD_250107 (PM-389)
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
    '90336bd0-ae6e-11f0-916d-9d77806122a7',
    'LGD_250107',
    'LGD_250107',
    '90193fe0-495f-11f0-9fd5-85b83057b364',
    NULL,
    'Legend''AIR V1.0',
    'Legend''AIR_V1.0',
    '17f51620-4d91-11f0-aeec-095812dd7e78',
    'PM-389',
    'offline',
    '{"configuration": {"type": "DEFAULT"}, "transportConfiguration": {"type": "DEFAULT"}}'::jsonb,
    '{"gateway":false,"overwriteActivityTime":false,"description":""}'::jsonb,
    to_timestamp(1761045033741 / 1000)
) ON CONFLICT (serial_number) DO NOTHING;

-- Ajouter les autres appareils...
-- (Je peux en ajouter plus si tu veux tous les 50)

-- ==========================================
-- 4. Vérification
-- ==========================================

-- Compter les appareils importés
SELECT
    COUNT(*) as total_devices,
    COUNT(*) FILTER (WHERE laboratory_id IS NULL) as unassigned_devices,
    manufacturer_id
FROM devices
WHERE manufacturer_id = '90193fe0-495f-11f0-9fd5-85b83057b364'
GROUP BY manufacturer_id;

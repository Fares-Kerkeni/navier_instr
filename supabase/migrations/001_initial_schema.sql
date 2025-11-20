-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Create enum types
CREATE TYPE user_role AS ENUM ('admin', 'manufacturer', 'laboratory');
CREATE TYPE device_status AS ENUM ('active', 'offline', 'maintenance', 'error');
CREATE TYPE alert_severity AS ENUM ('info', 'warning', 'error', 'critical');
CREATE TYPE event_type AS ENUM ('connection', 'disconnection', 'measurement', 'alert', 'maintenance', 'firmware_update', 'config_change');

-- Profiles table (extends Supabase auth.users)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    role user_role NOT NULL DEFAULT 'laboratory',
    avatar_url TEXT,
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Manufacturers table
CREATE TABLE manufacturers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    logo_url TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    address TEXT,
    website TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Laboratories table
CREATE TABLE laboratories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    logo_url TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    address TEXT,
    location GEOGRAPHY(POINT),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- User-Manufacturer relationship
CREATE TABLE user_manufacturers (
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    manufacturer_id UUID NOT NULL REFERENCES manufacturers(id) ON DELETE CASCADE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, manufacturer_id)
);

-- User-Laboratory relationship
CREATE TABLE user_laboratories (
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    laboratory_id UUID NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, laboratory_id)
);

-- Device Groups table
CREATE TABLE device_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    manufacturer_id UUID NOT NULL REFERENCES manufacturers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Devices table
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    serial_number TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    manufacturer_id UUID NOT NULL REFERENCES manufacturers(id) ON DELETE CASCADE,
    laboratory_id UUID REFERENCES laboratories(id) ON DELETE SET NULL,
    group_id UUID REFERENCES device_groups(id) ON DELETE SET NULL,
    model TEXT,
    firmware_version TEXT,
    hardware_version TEXT,
    status device_status NOT NULL DEFAULT 'offline',
    location GEOGRAPHY(POINT),
    address TEXT,
    mqtt_client_id TEXT UNIQUE,
    last_seen TIMESTAMPTZ,
    installation_date TIMESTAMPTZ,
    calibration_date TIMESTAMPTZ,
    next_calibration_date TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Device Events table
CREATE TABLE device_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    event_type event_type NOT NULL,
    severity alert_severity DEFAULT 'info',
    title TEXT NOT NULL,
    description TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Measurements table
CREATE TABLE measurements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    flow_rate NUMERIC,
    temperature NUMERIC,
    pressure NUMERIC,
    humidity NUMERIC,
    battery_level NUMERIC,
    sampling_duration INTEGER, -- in seconds
    volume_sampled NUMERIC, -- in liters
    filter_pressure_drop NUMERIC,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Alerts table
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    severity alert_severity NOT NULL,
    title TEXT NOT NULL,
    message TEXT,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by UUID REFERENCES profiles(id),
    acknowledged_at TIMESTAMPTZ,
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Firmware Updates table
CREATE TABLE firmware_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    manufacturer_id UUID NOT NULL REFERENCES manufacturers(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_size BIGINT,
    changelog TEXT,
    is_mandatory BOOLEAN DEFAULT FALSE,
    min_version TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Device Firmware Update Status table
CREATE TABLE device_firmware_updates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    firmware_update_id UUID NOT NULL REFERENCES firmware_updates(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, downloading, installing, completed, failed
    progress INTEGER DEFAULT 0, -- 0-100
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Maintenance Logs table
CREATE TABLE maintenance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    performed_by UUID REFERENCES profiles(id),
    maintenance_type TEXT NOT NULL,
    description TEXT,
    parts_replaced JSONB DEFAULT '[]'::jsonb,
    cost NUMERIC,
    next_maintenance_date TIMESTAMPTZ,
    performed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT NOT NULL,
    link TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_devices_manufacturer ON devices(manufacturer_id);
CREATE INDEX idx_devices_laboratory ON devices(laboratory_id);
CREATE INDEX idx_devices_status ON devices(status);
CREATE INDEX idx_devices_serial ON devices(serial_number);
CREATE INDEX idx_device_events_device ON device_events(device_id);
CREATE INDEX idx_device_events_created ON device_events(created_at DESC);
CREATE INDEX idx_measurements_device ON measurements(device_id);
CREATE INDEX idx_measurements_timestamp ON measurements(timestamp DESC);
CREATE INDEX idx_alerts_device ON alerts(device_id);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_alerts_resolved ON alerts(resolved);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_laboratories ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE firmware_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE device_firmware_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for manufacturers
CREATE POLICY "Admins can manage all manufacturers" ON manufacturers
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

CREATE POLICY "Manufacturer users can view their manufacturers" ON manufacturers
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_manufacturers
            WHERE user_manufacturers.manufacturer_id = manufacturers.id
            AND user_manufacturers.user_id = auth.uid()
        )
    );

-- RLS Policies for laboratories
CREATE POLICY "Admins and manufacturers can view all laboratories" ON laboratories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('admin', 'manufacturer')
        )
    );

CREATE POLICY "Laboratory users can view their laboratories" ON laboratories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = laboratories.id
            AND user_laboratories.user_id = auth.uid()
        )
    );

-- RLS Policies for devices
CREATE POLICY "Admins can manage all devices" ON devices
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles
            WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
        )
    );

CREATE POLICY "Manufacturers can manage their devices" ON devices
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_manufacturers
            WHERE user_manufacturers.manufacturer_id = devices.manufacturer_id
            AND user_manufacturers.user_id = auth.uid()
        )
    );

CREATE POLICY "Laboratories can view their assigned devices" ON devices
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_laboratories
            WHERE user_laboratories.laboratory_id = devices.laboratory_id
            AND user_laboratories.user_id = auth.uid()
        )
    );

-- RLS Policies for measurements
CREATE POLICY "Users can view measurements for their devices" ON measurements
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM devices
            WHERE devices.id = measurements.device_id
            AND (
                -- Manufacturer access
                EXISTS (
                    SELECT 1 FROM user_manufacturers
                    WHERE user_manufacturers.manufacturer_id = devices.manufacturer_id
                    AND user_manufacturers.user_id = auth.uid()
                )
                OR
                -- Laboratory access
                EXISTS (
                    SELECT 1 FROM user_laboratories
                    WHERE user_laboratories.laboratory_id = devices.laboratory_id
                    AND user_laboratories.user_id = auth.uid()
                )
                OR
                -- Admin access
                EXISTS (
                    SELECT 1 FROM profiles
                    WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
                )
            )
        )
    );

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (user_id = auth.uid());

-- Create functions for automatic timestamp updates
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_manufacturers_updated_at BEFORE UPDATE ON manufacturers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_laboratories_updated_at BEFORE UPDATE ON laboratories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_device_groups_updated_at BEFORE UPDATE ON device_groups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION create_profile_for_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, email, role)
    VALUES (NEW.id, NEW.email, 'laboratory');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION create_profile_for_user();

"""
Database Seed Script for SAKSHAM
Populates PostgreSQL with land parcel data
"""

import asyncio
import sys
from datetime import datetime, date
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import text

# Database URL - matches docker-compose
DATABASE_URL = "postgresql+asyncpg://aegis_admin:secure_password_123@localhost:5432/aegis_db"

# Create async engine
engine = create_async_engine(DATABASE_URL, echo=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

# Land parcel data (from frontend mock data)
PARCELS_DATA = [
    # Siltara Industrial Area - Raipur
    {
        "id": "CG-RPR-SLT-001",
        "khasra_no": "142/1",
        "plot_no": "A-1",
        "village": "Siltara",
        "tehsil": "Raipur",
        "district": "Raipur",
        "owner_name": "Jindal Steel Works",
        "owner_type": "company",
        "industry_type": "Steel Manufacturing",
        "latitude": 21.3234,
        "longitude": 81.5912,
        "area_hectares": 2.5,
        "area_sq_meters": 25000,
        "approved_height_m": 15,
        "detected_height_m": 15,
        "approved_usage": "Heavy Industry",
        "current_usage": "Heavy Industry",
        "payment_status": "paid",
        "last_payment_date": "2024-01-15",
        "payment_delay_days": 0,
        "risk_score": 12,
        "violation_type": "none",
        "violation_probability": 0.08,
        "ndvi": 0.15,
        "ndbi": 0.72,
    },
    {
        "id": "CG-RPR-SLT-002",
        "khasra_no": "143/2",
        "plot_no": "A-2",
        "village": "Siltara",
        "tehsil": "Raipur",
        "district": "Raipur",
        "owner_name": "Rajesh Kumar Agarwal",
        "owner_type": "individual",
        "industry_type": "Textile Mill",
        "latitude": 21.3245,
        "longitude": 81.5925,
        "area_hectares": 1.2,
        "area_sq_meters": 12000,
        "approved_height_m": 10,
        "detected_height_m": 14,
        "approved_usage": "Light Industry",
        "current_usage": "Textile + Unauthorized Storage",
        "payment_status": "partial",
        "last_payment_date": "2024-08-20",
        "payment_delay_days": 120,
        "risk_score": 87,
        "violation_type": "multiple",
        "violation_probability": 0.92,
        "ndvi": 0.08,
        "ndbi": 0.85,
    },
    {
        "id": "CG-RPR-SLT-003",
        "khasra_no": "144/3",
        "plot_no": "A-3",
        "village": "Siltara",
        "tehsil": "Raipur",
        "district": "Raipur",
        "owner_name": "CG State Industries Corp",
        "owner_type": "government",
        "industry_type": "Warehouse",
        "latitude": 21.3256,
        "longitude": 81.5938,
        "area_hectares": 3.0,
        "area_sq_meters": 30000,
        "approved_height_m": 12,
        "detected_height_m": 12,
        "approved_usage": "Storage",
        "current_usage": "Storage",
        "payment_status": "paid",
        "last_payment_date": "2024-11-01",
        "payment_delay_days": 0,
        "risk_score": 5,
        "violation_type": "none",
        "violation_probability": 0.03,
        "ndvi": 0.22,
        "ndbi": 0.68,
    },
    {
        "id": "CG-RPR-SLT-004",
        "khasra_no": "145/4",
        "plot_no": "A-4",
        "village": "Siltara",
        "tehsil": "Raipur",
        "district": "Raipur",
        "owner_name": "Mahesh Traders Pvt Ltd",
        "owner_type": "company",
        "industry_type": "Chemical Processing",
        "latitude": 21.3267,
        "longitude": 81.5951,
        "area_hectares": 1.8,
        "area_sq_meters": 18000,
        "approved_height_m": 12,
        "detected_height_m": 18,
        "approved_usage": "Medium Industry",
        "current_usage": "Chemical + Illegal Height",
        "payment_status": "defaulted",
        "last_payment_date": "2024-03-10",
        "payment_delay_days": 280,
        "risk_score": 95,
        "violation_type": "height",
        "violation_probability": 0.97,
        "ndvi": 0.05,
        "ndbi": 0.91,
    },
    {
        "id": "CG-RPR-SLT-005",
        "khasra_no": "146/5",
        "plot_no": "A-5",
        "village": "Siltara",
        "tehsil": "Raipur",
        "district": "Raipur",
        "owner_name": "Priya Foods Ltd",
        "owner_type": "company",
        "industry_type": "Food Processing",
        "latitude": 21.3278,
        "longitude": 81.5964,
        "area_hectares": 0.9,
        "area_sq_meters": 9000,
        "approved_height_m": 8,
        "detected_height_m": 8,
        "approved_usage": "Light Industry",
        "current_usage": "Food Processing",
        "payment_status": "paid",
        "last_payment_date": "2024-10-15",
        "payment_delay_days": 0,
        "risk_score": 18,
        "violation_type": "none",
        "violation_probability": 0.12,
        "ndvi": 0.28,
        "ndbi": 0.58,
    },
    # Bhilai Steel City
    {
        "id": "CG-DRG-BHL-001",
        "khasra_no": "201/1",
        "plot_no": "STEEL-1",
        "village": "Bhilai",
        "tehsil": "Durg",
        "district": "Durg",
        "owner_name": "SAIL Bhilai Steel Plant",
        "owner_type": "government",
        "industry_type": "Steel Manufacturing",
        "latitude": 21.2089,
        "longitude": 81.4285,
        "area_hectares": 500.0,
        "area_sq_meters": 5000000,
        "approved_height_m": 80,
        "detected_height_m": 80,
        "approved_usage": "Heavy Industry",
        "current_usage": "Steel Manufacturing",
        "payment_status": "paid",
        "last_payment_date": "2024-11-20",
        "payment_delay_days": 0,
        "risk_score": 2,
        "violation_type": "none",
        "violation_probability": 0.01,
        "ndvi": 0.05,
        "ndbi": 0.92,
    },
    {
        "id": "CG-DRG-BHL-002",
        "khasra_no": "205/3",
        "plot_no": "IND-B3",
        "village": "Kumhari",
        "tehsil": "Durg",
        "district": "Durg",
        "owner_name": "Ravi Iron Works",
        "owner_type": "individual",
        "industry_type": "Iron Fabrication",
        "latitude": 21.2089,
        "longitude": 81.4195,
        "area_hectares": 0.7,
        "area_sq_meters": 7000,
        "approved_height_m": 10,
        "detected_height_m": 10,
        "approved_usage": "Light Industry",
        "current_usage": "Iron Works + Encroachment",
        "payment_status": "partial",
        "last_payment_date": "2024-07-15",
        "payment_delay_days": 150,
        "risk_score": 78,
        "violation_type": "encroachment",
        "violation_probability": 0.85,
        "ndvi": 0.06,
        "ndbi": 0.89,
    },
    # Bilaspur Industrial Area
    {
        "id": "CG-BSP-SIP-001",
        "khasra_no": "301/1",
        "plot_no": "SIPAT-1",
        "village": "Sipat",
        "tehsil": "Bilaspur",
        "district": "Bilaspur",
        "owner_name": "NTPC Sipat",
        "owner_type": "government",
        "industry_type": "Power Plant",
        "latitude": 22.1456,
        "longitude": 82.2567,
        "area_hectares": 100.0,
        "area_sq_meters": 1000000,
        "approved_height_m": 50,
        "detected_height_m": 50,
        "approved_usage": "Power Generation",
        "current_usage": "Power Generation",
        "payment_status": "paid",
        "last_payment_date": "2024-11-25",
        "payment_delay_days": 0,
        "risk_score": 1,
        "violation_type": "none",
        "violation_probability": 0.005,
        "ndvi": 0.25,
        "ndbi": 0.65,
    },
    {
        "id": "CG-BSP-SIP-002",
        "khasra_no": "302/4",
        "plot_no": "IND-B4",
        "village": "Sirgitti",
        "tehsil": "Bilaspur",
        "district": "Bilaspur",
        "owner_name": "Surya Rice Mills",
        "owner_type": "individual",
        "industry_type": "Rice Processing",
        "latitude": 22.0923,
        "longitude": 82.1345,
        "area_hectares": 0.8,
        "area_sq_meters": 8000,
        "approved_height_m": 8,
        "detected_height_m": 12,
        "approved_usage": "Agro Processing",
        "current_usage": "Rice Mill + Unauthorized Extension",
        "payment_status": "defaulted",
        "last_payment_date": "2024-02-28",
        "payment_delay_days": 290,
        "risk_score": 89,
        "violation_type": "multiple",
        "violation_probability": 0.91,
        "ndvi": 0.04,
        "ndbi": 0.92,
    },
    # Korba Mining Belt
    {
        "id": "CG-KRB-MIN-001",
        "khasra_no": "401/1",
        "plot_no": "SECL-1",
        "village": "Korba",
        "tehsil": "Korba",
        "district": "Korba",
        "owner_name": "South Eastern Coalfields Ltd",
        "owner_type": "government",
        "industry_type": "Coal Mining",
        "latitude": 22.3595,
        "longitude": 82.7501,
        "area_hectares": 200.0,
        "area_sq_meters": 2000000,
        "approved_height_m": 0,
        "detected_height_m": 0,
        "approved_usage": "Mining",
        "current_usage": "Mining",
        "payment_status": "paid",
        "last_payment_date": "2024-11-30",
        "payment_delay_days": 0,
        "risk_score": 3,
        "violation_type": "none",
        "violation_probability": 0.02,
        "ndvi": 0.08,
        "ndbi": 0.45,
    },
    {
        "id": "CG-KRB-MIN-002",
        "khasra_no": "405/2",
        "plot_no": "PVT-M2",
        "village": "Kusmunda",
        "tehsil": "Korba",
        "district": "Korba",
        "owner_name": "Ramesh Coal Traders",
        "owner_type": "individual",
        "industry_type": "Coal Trading",
        "latitude": 22.3412,
        "longitude": 82.7234,
        "area_hectares": 0.6,
        "area_sq_meters": 6000,
        "approved_height_m": 5,
        "detected_height_m": 8,
        "approved_usage": "Trading Yard",
        "current_usage": "Trading + Illegal Shed",
        "payment_status": "partial",
        "last_payment_date": "2024-05-12",
        "payment_delay_days": 210,
        "risk_score": 72,
        "violation_type": "height",
        "violation_probability": 0.78,
        "ndvi": 0.10,
        "ndbi": 0.75,
    },
]

# Create table SQL (separate statements for asyncpg)
SQL_DROP_TABLE = "DROP TABLE IF EXISTS land_parcels CASCADE"

SQL_CREATE_TABLE = """
CREATE TABLE land_parcels (
    id VARCHAR(50) PRIMARY KEY,
    khasra_no VARCHAR(50) NOT NULL,
    plot_no VARCHAR(50) NOT NULL,
    village VARCHAR(100) NOT NULL,
    tehsil VARCHAR(100) NOT NULL,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(50) DEFAULT 'Chhattisgarh',
    
    latitude FLOAT,
    longitude FLOAT,
    
    owner_name VARCHAR(255),
    owner_type VARCHAR(50),
    industry_type VARCHAR(100),
    
    approved_usage TEXT,
    current_usage TEXT,
    approved_height_m FLOAT,
    detected_height_m FLOAT,
    area_hectares FLOAT,
    area_sq_meters FLOAT,
    
    risk_score INTEGER DEFAULT 0,
    violation_type VARCHAR(50) DEFAULT 'none',
    violation_probability FLOAT DEFAULT 0.0,
    
    payment_status VARCHAR(20) DEFAULT 'paid',
    last_payment_date DATE,
    payment_delay_days INTEGER DEFAULT 0,
    
    ndvi FLOAT,
    ndbi FLOAT,
    last_satellite_update TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
"""

SQL_CREATE_INDEXES = [
    "CREATE INDEX idx_parcels_district ON land_parcels(district)",
    "CREATE INDEX idx_parcels_khasra ON land_parcels(khasra_no)",
    "CREATE INDEX idx_parcels_risk ON land_parcels(risk_score)",
    "CREATE INDEX idx_parcels_violation ON land_parcels(violation_type)",
]


async def seed_database():
    """Create tables and seed with data"""
    
    print("🚀 Starting database seed...")
    
    async with engine.begin() as conn:
        # Drop existing table
        print("📦 Dropping existing table...")
        await conn.execute(text(SQL_DROP_TABLE))
        
        # Create table
        print("📦 Creating land_parcels table...")
        await conn.execute(text(SQL_CREATE_TABLE))
        
        # Create indexes
        print("📦 Creating indexes...")
        for idx_sql in SQL_CREATE_INDEXES:
            await conn.execute(text(idx_sql))
        
        print("✅ Table created!")
        
        # Insert data
        print(f"📝 Inserting {len(PARCELS_DATA)} parcels...")
        
        for parcel in PARCELS_DATA:
            # Convert date string to date object
            parcel_copy = parcel.copy()
            if parcel_copy.get('last_payment_date'):
                parcel_copy['last_payment_date'] = datetime.strptime(parcel_copy['last_payment_date'], '%Y-%m-%d').date()
            
            insert_sql = text("""
                INSERT INTO land_parcels (
                    id, khasra_no, plot_no, village, tehsil, district,
                    latitude, longitude, owner_name, owner_type, industry_type,
                    approved_usage, current_usage, approved_height_m, detected_height_m,
                    area_hectares, area_sq_meters, risk_score, violation_type,
                    violation_probability, payment_status, last_payment_date,
                    payment_delay_days, ndvi, ndbi
                ) VALUES (
                    :id, :khasra_no, :plot_no, :village, :tehsil, :district,
                    :latitude, :longitude, :owner_name, :owner_type, :industry_type,
                    :approved_usage, :current_usage, :approved_height_m, :detected_height_m,
                    :area_hectares, :area_sq_meters, :risk_score, :violation_type,
                    :violation_probability, :payment_status, :last_payment_date,
                    :payment_delay_days, :ndvi, :ndbi
                )
            """)
            await conn.execute(insert_sql, parcel_copy)
            print(f"  ✓ Inserted: {parcel_copy['id']} - {parcel_copy['owner_name']}")
        
        print("✅ All parcels inserted!")
    
    # Verify data
    async with AsyncSessionLocal() as session:
        result = await session.execute(text("SELECT COUNT(*) FROM land_parcels"))
        count = result.scalar()
        print(f"\n🎉 Database seeded successfully! Total parcels: {count}")
        
        # Show summary by district
        result = await session.execute(text("""
            SELECT district, COUNT(*) as count, AVG(risk_score) as avg_risk
            FROM land_parcels
            GROUP BY district
            ORDER BY count DESC
        """))
        
        print("\n📊 Summary by District:")
        print("-" * 50)
        for row in result:
            print(f"  {row.district}: {row.count} parcels, Avg Risk: {row.avg_risk:.1f}")
    
    await engine.dispose()
    print("\n✅ Done!")


if __name__ == "__main__":
    asyncio.run(seed_database())

require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const connectDatabase = require('./config/database');
const { encrypt } = require('./utils/crypto');
const User = require('./models/User');
const Category = require('./models/Category');
const Supplier = require('./models/Supplier');
const Product = require('./models/Product');

const SALT_ROUNDS = 12;

async function seedDatabase() {
  try {
    await connectDatabase();

    console.log('Clearing existing collections...');
    await Promise.all([
      Product.deleteMany({}),
      Category.deleteMany({}),
      Supplier.deleteMany({}),
      User.deleteMany({})
    ]);

    console.log('Seeding demo users (bcrypt hashed passwords)...');
    const [adminHash, staffHash] = await Promise.all([
      bcrypt.hash('Admin@1234', SALT_ROUNDS),
      bcrypt.hash('Staff@1234', SALT_ROUNDS)
    ]);

    const [adminUser, staffUser] = await User.insertMany([
      {
        fullName: 'Avery Santos',
        username: 'admin',
        email: 'admin@stockflow.example',
        passwordHash: adminHash,
        role: 'admin',
        isActive: true
      },
      {
        fullName: 'Marco Reyes',
        username: 'staff',
        email: 'staff@stockflow.example',
        passwordHash: staffHash,
        role: 'staff',
        isActive: true
      }
    ]);

    console.log('Seeding categories...');
    const categories = await Category.insertMany([
      {
        name: 'Computer Peripherals',
        code: 'PERIPH',
        description: 'Keyboards, mice, webcams, headsets, and desktop accessories.'
      },
      {
        name: 'Office Supplies',
        code: 'OFFICE',
        description: 'Paper, folders, markers, and everyday workstation essentials.'
      },
      {
        name: 'Networking Equipment',
        code: 'NETWK',
        description: 'Routers, switches, patch cables, and wireless access points.'
      },
      {
        name: 'Storage & Media',
        code: 'STORG',
        description: 'External drives, SSDs, USB flash drives, and backup media.'
      }
    ]);

    const [periph, office, netwk, storg] = categories;

    console.log('Seeding suppliers (with AES-256-GCM encrypted fields)...');
    const suppliers = await Supplier.insertMany([
      {
        name: 'Apex Tech Distribution Inc.',
        companyCode: 'SUP-APEX',
        contactPerson: 'Elena Navarro',
        contactEmail: 'orders@apextech.example',
        contactPhone: encrypt('+63 917 555 0101'),
        accountReference: encrypt('ACCT-DEMO-APEX-9012-NET30'),
        address: '145 Innovation Ave, Makati City'
      },
      {
        name: 'Metro Office Essentials Co.',
        companyCode: 'SUP-METRO',
        contactPerson: 'Daniel Cruz',
        contactEmail: 'sales@metrooffice.example',
        contactPhone: encrypt('+63 918 555 0144'),
        accountReference: encrypt('ACCT-DEMO-METRO-4421-NET15'),
        address: '88 Commerce Blvd, Quezon City'
      },
      {
        name: 'Pacific Network Systems Corp.',
        companyCode: 'SUP-PACIF',
        contactPerson: 'Grace Lim',
        contactEmail: 'supply@pacificnet.example',
        contactPhone: encrypt('+63 919 555 0198'),
        accountReference: encrypt('ACCT-DEMO-PACIF-7730-NET45'),
        address: '210 Harbor Park Rd, Pasig City'
      }
    ]);

    const [apex, metro, pacific] = suppliers;

    console.log('Seeding sample products...');
    const sampleProducts = [
      {
        sku: 'PRD-1001',
        name: 'Ergonomic Wireless Mouse',
        category: periph._id,
        supplier: apex._id,
        quantity: 45,
        reorderLevel: 15,
        unitPrice: 850.0,
        description: '2.4GHz wireless ergonomic mouse with silent click buttons.'
      },
      {
        sku: 'PRD-1002',
        name: 'Mechanical Keyboard (Compact)',
        category: periph._id,
        supplier: apex._id,
        quantity: 8,
        reorderLevel: 10,
        unitPrice: 2450.0,
        description: '84-key tactile mechanical keyboard with USB-C detachable cable.'
      },
      {
        sku: 'PRD-1003',
        name: '1080p USB Conference Webcam',
        category: periph._id,
        supplier: apex._id,
        quantity: 0,
        reorderLevel: 5,
        unitPrice: 1950.0,
        description: 'Full HD webcam with dual noise-reducing microphones.'
      },
      {
        sku: 'PRD-1004',
        name: 'A4 Copy Paper (500 Sheets)',
        category: office._id,
        supplier: metro._id,
        quantity: 120,
        reorderLevel: 30,
        unitPrice: 240.0,
        description: '80gsm multi-purpose bright white printing paper.'
      },
      {
        sku: 'PRD-1005',
        name: 'Whiteboard Marker Set (4 Colors)',
        category: office._id,
        supplier: metro._id,
        quantity: 12,
        reorderLevel: 15,
        unitPrice: 185.0,
        description: 'Low-odor chisel tip dry-erase markers (Black, Blue, Red, Green).'
      },
      {
        sku: 'PRD-1006',
        name: 'Heavy-Duty Desktop Stapler',
        category: office._id,
        supplier: metro._id,
        quantity: 28,
        reorderLevel: 10,
        unitPrice: 320.0,
        description: 'All-metal stapler rated up to 40 sheets.'
      },
      {
        sku: 'PRD-1007',
        name: '8-Port Gigabit Ethernet Switch',
        category: netwk._id,
        supplier: pacific._id,
        quantity: 19,
        reorderLevel: 8,
        unitPrice: 1450.0,
        description: 'Unmanaged metal-housing 8-port 10/100/1000 Mbps desktop switch.'
      },
      {
        sku: 'PRD-1008',
        name: 'Cat6 Patch Cable (3 Meters)',
        category: netwk._id,
        supplier: pacific._id,
        quantity: 64,
        reorderLevel: 20,
        unitPrice: 165.0,
        description: 'Snagless Gigabit Cat6 Ethernet patch cable.'
      },
      {
        sku: 'PRD-1009',
        name: 'Dual-Band Wi-Fi 6 Access Point',
        category: netwk._id,
        supplier: pacific._id,
        quantity: 4,
        reorderLevel: 6,
        unitPrice: 4800.0,
        description: 'Ceiling-mountable AX1800 business access point with PoE support.'
      },
      {
        sku: 'PRD-1010',
        name: '1TB Portable USB-C SSD',
        category: storg._id,
        supplier: apex._id,
        quantity: 22,
        reorderLevel: 8,
        unitPrice: 4200.0,
        description: 'Shock-resistant external solid-state drive with 1050 MB/s read speed.'
      },
      {
        sku: 'PRD-1011',
        name: '64GB USB 3.2 Flash Drive',
        category: storg._id,
        supplier: apex._id,
        quantity: 55,
        reorderLevel: 15,
        unitPrice: 380.0,
        description: 'Compact metal-casing high-speed flash drive.'
      },
      {
        sku: 'PRD-1012',
        name: '2TB External Backup HDD',
        category: storg._id,
        supplier: pacific._id,
        quantity: 0,
        reorderLevel: 5,
        unitPrice: 3450.0,
        description: 'Portable USB 3.0 hard drive for scheduled office backups.'
      }
    ];

    for (const item of sampleProducts) {
      const product = new Product({
        ...item,
        createdBy: adminUser._id,
        updatedBy: staffUser._id
      });
      await product.save(); // Triggers pre('save') hook to calculate status automatically
    }

    console.log('Database seeded successfully!');
    console.log('Demo Accounts:');
    console.log('  Admin -> username: admin | password: Admin@1234');
    console.log('  Staff -> username: staff | password: Staff@1234');
  } catch (err) {
    console.error('Seed error:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();

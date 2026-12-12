/**
 * core/seed.js - Seeds MongoDB Atlas with sample users, customers, and AI-analyzed tickets.
 * Talks to: core/db.js, auth/user.model.js, customers/customer.model.js, tickets/ticket.model.js, ai/aiEngine.js.
 * Run via: npm run seed
 */

const mongoose = require('mongoose');
const connectDB = require('./db');
const User = require('../auth/user.model');
const Customer = require('../customers/customer.model');
const Ticket = require('../tickets/ticket.model');
const Reply = require('../tickets/reply.model');
const aiEngine = require('../ai/aiEngine');

async function seed() {
  try {
    await connectDB();
    aiEngine.ensureModelLoaded();

    // Clear existing data for a clean seed
    await Promise.all([
      User.deleteMany({}),
      Customer.deleteMany({}),
      Ticket.deleteMany({}),
      Reply.deleteMany({}),
    ]);

    // 1. Create Admin and Agent users
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@supportiq.com',
      password: 'Admin@123',
      role: 'admin',
    });

    const agent = await User.create({
      name: 'Support Agent',
      email: 'agent@supportiq.com',
      password: 'Agent@123',
      role: 'agent',
    });

    // 2. Create 5 sample customers
    const customers = await Customer.insertMany([
      {
        name: 'Alice Johnson',
        email: 'user@supportiq.com',
        phone: '+1-555-0101',
        company: 'Acme Corp',
        plan: 'pro',
        tags: ['vip', 'saas'],
        notes: 'Primary demo customer linked to user@supportiq.com',
        createdBy: admin._id,
      },
      {
        name: 'Bob Smith',
        email: 'bob@techstart.io',
        phone: '+1-555-0102',
        company: 'TechStart IO',
        plan: 'enterprise',
        tags: ['enterprise'],
        createdBy: admin._id,
      },
      {
        name: 'Carol Davis',
        email: 'carol@designhub.co',
        phone: '+1-555-0103',
        company: 'DesignHub',
        plan: 'free',
        tags: ['trial'],
        createdBy: agent._id,
      },
      {
        name: 'David Lee',
        email: 'david@cloudware.net',
        phone: '+1-555-0104',
        company: 'CloudWare',
        plan: 'pro',
        tags: ['api-user'],
        createdBy: agent._id,
      },
      {
        name: 'Eva Martinez',
        email: 'eva@retailplus.com',
        phone: '+1-555-0105',
        company: 'RetailPlus',
        plan: 'enterprise',
        tags: ['ecommerce'],
        createdBy: admin._id,
      },
    ]);

    // 3. Create Customer user linked to Alice Johnson (customers[0])
    const customerUser = await User.create({
      name: 'Alice Johnson',
      email: 'user@supportiq.com',
      password: 'User@123',
      role: 'customer',
      linkedCustomer: customers[0]._id,
    });

    // 4. Create 8 sample tickets run through the local AI engine
    const sampleTickets = [
      {
        customer: customers[0],
        subject: 'Charged twice for my Pro subscription',
        message: 'I was charged twice on my credit card this morning. Please refund me immediately!',
        assignedTo: agent._id,
        createdBy: customerUser._id,
      },
      {
        customer: customers[1],
        subject: 'Production server outage 500 error',
        message: 'Our dashboard is completely down and returning 500 internal server error. Urgent help needed!',
        assignedTo: agent._id,
        createdBy: admin._id,
      },
      {
        customer: customers[2],
        subject: 'Cannot login to my account',
        message: 'I forgot my password and my account is locked after too many login attempts.',
        assignedTo: agent._id,
        createdBy: agent._id,
      },
      {
        customer: customers[3],
        subject: 'Package delayed in transit',
        message: 'My hardware kit tracking number has been stuck in transit for 6 days without updates.',
        assignedTo: null,
        createdBy: agent._id,
      },
      {
        customer: customers[4],
        subject: 'Love the new dashboard design!',
        message: 'Your support team was amazing and the new analytics UI is super fast and helpful.',
        assignedTo: null,
        createdBy: admin._id,
      },
      {
        customer: customers[0],
        subject: 'Need PDF invoice for accounting',
        message: 'Could you please send me the PDF invoice receipt for last month billing?',
        assignedTo: agent._id,
        createdBy: customerUser._id,
      },
      {
        customer: customers[1],
        subject: 'Question about SOC2 security certification',
        message: 'Where can we download your SOC2 compliance report and privacy policy?',
        assignedTo: null,
        createdBy: admin._id,
      },
      {
        customer: customers[2],
        subject: 'Feature request: dark mode',
        message: 'It would be great if you could add dark mode and Excel export to the reports page.',
        assignedTo: null,
        createdBy: agent._id,
      },
    ];

    const createdTickets = [];
    for (const item of sampleTickets) {
      const ai = aiEngine.analyzeTicket(item.subject, item.message, item.customer.name);
      const similar = aiEngine.findSimilarTickets(
        `${item.subject} ${item.message}`,
        createdTickets
      );

      const ticket = await Ticket.create({
        customer: item.customer._id,
        subject: item.subject,
        message: item.message,
        category: ai.category,
        priority: ai.priority,
        sentiment: ai.sentiment,
        aiSummary: ai.summary,
        aiSuggestedReply: ai.suggestedReply,
        aiConfidence: ai.confidence,
        aiSource: ai.source,
        similarTickets: similar.map((s) => s._id),
        assignedTo: item.assignedTo,
        createdBy: item.createdBy,
      });
      createdTickets.push(ticket);
    }

    console.log('\n=== SupportIQ Seed Complete ===');
    console.log('Users created: 3 (admin@supportiq.com, agent@supportiq.com, user@supportiq.com)');
    console.log(`Customers created: ${customers.length}`);
    console.log(`Tickets created & AI-analyzed: ${createdTickets.length}\n`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();

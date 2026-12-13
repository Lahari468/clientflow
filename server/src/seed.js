import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Client from './models/Client.js';
import Project from './models/Project.js';
import Task from './models/Task.js';

const day = (offset) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};
const S = { P: 'Pending', I: 'In Progress', C: 'Completed' };

const clients = [
  { name: 'Priya Nair', email: 'priya@northwindcoffee.com', company: 'Northwind Coffee Co.', phone: '+91 98450 11223', address: '14 MG Road, Bengaluru, KA' },
  { name: 'Daniel Foster', email: 'daniel@luminahealth.io', company: 'Lumina Health', phone: '+1 415 555 0134', address: '220 Pine St, San Francisco, CA' },
  { name: 'Aisha Rahman', email: 'aisha@brightpath.edu', company: 'BrightPath Academy', phone: '+971 50 123 4567', address: 'Dubai Knowledge Park, Dubai' },
  { name: 'Marco Bellini', email: 'marco@orbitlogistics.eu', company: 'Orbit Logistics', phone: '+39 02 5550 1789', address: 'Via Torino 21, Milan' },
  { name: 'Sofia Alvarez', email: 'sofia@verdeinteriors.co', company: 'Verde Interiors', phone: '+34 91 555 0102', address: 'Calle Serrano 45, Madrid' },
];

// tasks: [title, statusCode, dueOffsetDays]
const projects = [
  { title: 'Brand Website Redesign', description: 'Full redesign of the Northwind marketing site with a new menu, store locator and online ordering links.', client: 0, start: -40, deadline: 21, status: 'Active',
    tasks: [['Kickoff call and brand questionnaire', 'C', -38], ['Sitemap and wireframes', 'C', -28], ['Homepage visual design', 'C', -15], ['Build store locator', 'I', 5], ['Menu page CMS integration', 'I', 9], ['Content migration', 'P', 14], ['QA and launch checklist', 'P', 19]] },
  { title: 'Seasonal Campaign Landing Pages', description: 'Three campaign landing pages for the autumn blends launch with email capture.', client: 0, start: -10, deadline: 30, status: 'Planning',
    tasks: [['Campaign brief sign-off', 'I', 2], ['Copy deck', 'P', 8], ['Landing page design', 'P', 15]] },
  { title: 'Patient Portal MVP', description: 'Secure portal for patients to book appointments and download reports.', client: 1, start: -60, deadline: 45, status: 'Active',
    tasks: [['Requirements workshop', 'C', -55], ['User flow mapping', 'C', -48], ['Design system setup', 'C', -35], ['Appointment booking UI', 'C', -18], ['Reports download module', 'I', 7], ['Accessibility audit', 'P', 25], ['Pilot launch with 2 clinics', 'P', 40]] },
  { title: 'Learning Platform Onboarding Flow', description: 'Redesign the first-run experience for new students and parents.', client: 2, start: -75, deadline: -5, status: 'Completed',
    tasks: [['User interviews', 'C', -70], ['Onboarding prototype', 'C', -55], ['Usability testing', 'C', -40], ['Handoff documentation', 'C', -10]] },
  { title: 'Fleet Tracking Dashboard', description: 'Real-time dashboard for dispatchers showing vehicle status, ETAs and alerts.', client: 3, start: -20, deadline: 60, status: 'Active',
    tasks: [['API access and data audit', 'C', -15], ['Dashboard layout design', 'I', 3], ['Map component integration', 'P', 20], ['Alert rules configuration', 'P', 35]] },
  { title: 'Showroom Booking Microsite', description: 'Simple microsite where customers book design consultations. Paused pending client budget approval.', client: 4, start: -30, deadline: 40, status: 'On Hold',
    tasks: [['Competitor review', 'C', -25], ['Booking flow wireframes', 'P', 10], ['Calendar integration spike', 'P', 18]] },
  { title: 'Logistics Brand Guidelines', description: 'Visual identity guidelines and slide templates for the sales team.', client: 3, start: -5, deadline: 25, status: 'Planning',
    tasks: [['Audit existing materials', 'I', 1], ['Logo usage rules', 'P', 9], ['Slide template pack', 'P', 20]] },
];

async function seed() {
  await connectDB();
  await Promise.all([Task.deleteMany({}), Project.deleteMany({}), Client.deleteMany({})]);

  const createdClients = await Client.insertMany(clients);
  let taskCount = 0;

  for (const p of projects) {
    const project = await Project.create({
      title: p.title,
      description: p.description,
      client: createdClients[p.client]._id,
      startDate: day(p.start),
      deadline: day(p.deadline),
      status: p.status,
    });
    await Task.insertMany(
      p.tasks.map(([title, s, due]) => ({
        title,
        description: `${title} for ${p.title}.`,
        project: project._id,
        status: S[s],
        dueDate: day(due),
      }))
    );
    taskCount += p.tasks.length;
  }

  console.log(`Seeded ${createdClients.length} clients, ${projects.length} projects, ${taskCount} tasks.`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});

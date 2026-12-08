const EventEmitter = require('events');

/**
 * Custom EventEmitter for MediSlot appointment lifecycle events.
 * Exported as a single shared instance across the application.
 */
class AppointmentEvents extends EventEmitter {}

const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;

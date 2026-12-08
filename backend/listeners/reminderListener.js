const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Registers the appointment-booked listener once when the server starts.
 * Simulates sending an SMS reminder asynchronously (2 seconds) without blocking
 * the HTTP 201 response, and catches all errors so the server never crashes.
 */
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate = date ? new Date(date).toISOString().split('T')[0] : 'N/A';

    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment ${appointmentNo} with ${doctorName} on ${formattedDate} at ${timeSlot}`
    );

    // Simulate 2-second SMS gateway dispatch
    await delay(2000);

    console.log(
      `[REMINDER] done  | ${new Date().toISOString()} | SMS reminder sent for ${appointmentNo}`
    );
  } catch (error) {
    console.error(
      `[REMINDER] error | ${new Date().toISOString()} | Failed to process reminder: ${error.message}`
    );
  }
});

// Prevent unhandled 'error' event crashes on the EventEmitter
appointmentEvents.on('error', (error) => {
  console.error(`[EVENT_EMITTER] error | ${new Date().toISOString()} | ${error.message}`);
});

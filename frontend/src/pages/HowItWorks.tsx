import home from '../assets/how-it-works/01-home.png';
import bookingError from '../assets/how-it-works/02-booking-error.png';
import held from '../assets/how-it-works/03-held.png';
import confirmed from '../assets/how-it-works/04-confirmed.png';
import errorImage from '../assets/how-it-works/05-error.png';

export default function HowItWorks() {
  return (
    <section>
      <h1>How ServiceForge works</h1>
      <ol>
        <li>Choose a technician and review booked jobs.</li>
        <li>Reserve parts for a scheduled job.</li>
        <li>Confirm or release reservations as work progresses.</li>
        <li>Filter the job board to coordinate the team.</li>
      </ol>
      <div className="grid">
        <img src={home} alt="ServiceForge dashboard" />
        <img src={bookingError} alt="Booking error" />
        <img src={held} alt="Reserved parts" />
        <img src={confirmed} alt="Confirmed reservation" />
        <img src={errorImage} alt="ServiceForge error" />
      </div>
    </section>
  );
}

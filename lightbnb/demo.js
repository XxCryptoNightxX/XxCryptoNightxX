(() => {
  const day = 86400000;
  const relativeDate = days => new Date(Date.now() + days * day).toISOString().slice(0, 10);
  const stored = JSON.parse(localStorage.getItem('portfolio:lightbnb') || '{}');
  const completedStay = {
    id: 'sample-stay', property_id: '1', title: 'Harbour House', city: 'Halifax',
    cost_per_night: 18200, nights: 3, start_date: relativeDate(-30), end_date: relativeDate(-27),
  };
  const state = { signedIn: true, hosted: [], trips: [completedStay], ...stored };
  const sampleListings = fetch('./listings.json').then(response => {
    if (!response.ok) throw new Error('The sample listings could not load.');
    return response.json();
  });
  const guest = { id: 'demo', name: 'Demo guest' };
  const today = () => relativeDate(0);
  const save = () => localStorage.setItem('portfolio:lightbnb', JSON.stringify(state));
  const available = (id, start, end) => !state.trips.some(trip =>
    trip.property_id === id && !trip.cancelled && start < trip.end_date && trip.start_date < end
  );

  window.request = async (path, { method = 'GET', data } = {}) => {
    const { pathname, searchParams } = new URL(path, location.href);
    const body = Object.fromEntries(new URLSearchParams(data));
    if (pathname === '/users/me') return { user: state.signedIn ? guest : null };
    if (pathname === '/users/login' || pathname === '/users/logout') {
      state.signedIn = pathname === '/users/login';
      save();
      return { user: state.signedIn ? guest : null };
    }

    const properties = [...await sampleListings, ...state.hosted].map(property => {
      const ratings = state.trips.filter(trip => trip.property_id === String(property.id) && trip.rating)
        .map(trip => trip.rating);
      return ratings.length
        ? { ...property, average_rating: Number((ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)) }
        : property;
    });
    if (pathname === '/api/properties' && method === 'GET') {
      const city = (searchParams.get('city') || '').trim().toLowerCase();
      const minimum = Number(searchParams.get('minimum_price_per_night') || 0) * 100;
      const maximum = Number(searchParams.get('maximum_price_per_night') || Infinity) * 100;
      const rating = Number(searchParams.get('minimum_rating') || 0);
      const start = searchParams.get('start_date');
      const end = searchParams.get('end_date');
      if (minimum > maximum || Boolean(start) !== Boolean(end) || (start && start >= end)) {
        throw new Error('Enter a valid price range and check-in and checkout dates.');
      }
      return { properties: properties.filter(property =>
        property.city.toLowerCase().includes(city) && property.cost_per_night >= minimum &&
        property.cost_per_night <= maximum && (property.average_rating || 0) >= rating &&
        (!start || available(String(property.id), start, end))
      ) };
    }
    if (!state.signedIn) throw new Error('Continue as the demo guest first.');
    if (pathname === '/api/properties') {
      const photo = body.thumbnail_photo_url || '';
      if (photo && new URL(photo).protocol !== 'https:') throw new Error('Use an HTTPS photo URL.');
      const property = { ...body, id: crypto.randomUUID(), average_rating: null,
        cost_per_night: Math.round(Number(body.cost_per_night) * 100) };
      state.hosted.push(property);
      save();
      return { property };
    }
    if (pathname === '/api/reservations' && method === 'GET') {
      return { reservations: state.trips.map(trip => {
        const status = trip.cancelled ? 'Cancelled' : trip.end_date <= today() ? 'Completed'
          : trip.start_date <= today() ? 'In progress' : 'Upcoming';
        return { ...trip, status, can_review: status === 'Completed' && !trip.rating };
      }) };
    }
    if (pathname === '/api/reservations') {
      const property = properties.find(item => String(item.id) === body.property_id);
      const { start_date, end_date } = body;
      if (!property || !start_date || !end_date || start_date < today() || start_date >= end_date) {
        throw new Error('Pick a future checkout after check-in.');
      }
      if (!available(body.property_id, start_date, end_date)) throw new Error('Those dates are unavailable.');
      state.trips.unshift({
        id: crypto.randomUUID(), ...body, title: property.title, city: property.city,
        cost_per_night: property.cost_per_night, nights: (Date.parse(end_date) - Date.parse(start_date)) / day,
      });
      save();
      return { reservation: state.trips[0] };
    }
    const [, id, action] = pathname.match(/^\/api\/reservations\/([^/]+)\/(cancel|review)$/) || [];
    const trip = state.trips.find(item => item.id === id && !item.cancelled);
    if (trip && action === 'cancel' && trip.start_date > today()) trip.cancelled = true;
    else if (trip && action === 'review' && trip.end_date <= today() && !trip.rating && /^[1-5]$/.test(body.rating)) {
      trip.rating = Number(body.rating);
      trip.review = body.message;
    } else throw new Error('This reservation cannot be changed.');
    save();
    return { reservation: trip };
  };
})();

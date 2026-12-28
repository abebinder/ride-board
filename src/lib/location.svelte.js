// Where this person is, for the blue dot on the maps. It stays in the browser, except that
// the post form uses it to fill in the start.
export const here = $state({ fix: null }); // { lat, lng, accuracy in meters }

let started = null;

// Asks for permission the first time, then keeps `here` up to date while the page is open. Done once there's a location.
export function followLocation() {
  started ??= new Promise((resolve, reject) => {
    const watch = navigator.geolocation.watchPosition(({ coords }) => {
      here.fix = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
      resolve();
    }, (error) => {
      // A phone often loses its location for a moment. Only give up if it never had one, or isn't allowed it anymore.
      if (here.fix && error.code !== error.PERMISSION_DENIED) return;
      navigator.geolocation.clearWatch(watch);
      here.fix = null;
      started = null; // so the button can try again
      reject(error);
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  });
  return started;
}

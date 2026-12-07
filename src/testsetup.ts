// Fast tidszon i testerna, så att sommartid och midnatt testas likadant överallt.
process.env.TZ = 'Europe/Stockholm'

// IndexedDB finns inte i Node. fake-indexeddb ger en komplett implementation i minnet.
import 'fake-indexeddb/auto'

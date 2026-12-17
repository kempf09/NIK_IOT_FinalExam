// Study content for the site. Edit this file to add topics, flashcards and quiz questions.
// Everything below is SAMPLE content on general IoT basics — replace it with your official exam topics.
window.STUDY = {
  topics: [
    { id: "protocols", title: "IoT application protocols (MQTT, CoAP)" },
    { id: "radio", title: "Low-power wireless (Zigbee, BLE, LoRaWAN)" },
    { id: "wsn", title: "Wireless sensor networks and energy" },
    { id: "arch", title: "IoT architecture (edge, fog, cloud)" }
  ],

  cards: [
    { topic: "protocols", q: "What messaging pattern does MQTT use?", a: "Publish/subscribe through a central broker. Clients publish to topics; the broker forwards messages to clients subscribed to those topics." },
    { topic: "protocols", q: "What are MQTT's three QoS levels?", a: "QoS 0: at most once. QoS 1: at least once (duplicates possible). QoS 2: exactly once (four-step handshake)." },
    { topic: "protocols", q: "Default MQTT ports?", a: "1883 for plain TCP, 8883 for MQTT over TLS." },
    { topic: "protocols", q: "What is CoAP and what does it run over?", a: "Constrained Application Protocol: a REST-style (GET/POST/PUT/DELETE) protocol for constrained devices, running over UDP (default port 5683)." },
    { topic: "protocols", q: "CoAP confirmable vs non-confirmable messages?", a: "Confirmable (CON) messages must be acknowledged (ACK) and are retransmitted if not; non-confirmable (NON) messages are sent without acknowledgement." },
    { topic: "radio", q: "Which IEEE standard are Zigbee's physical and MAC layers based on?", a: "IEEE 802.15.4." },
    { topic: "radio", q: "What are the three Zigbee device roles?", a: "Coordinator (starts and manages the network), router (relays traffic), end device (sleeps a lot, talks only to its parent)." },
    { topic: "radio", q: "What topology does LoRaWAN use?", a: "Star of stars: end devices talk to gateways, which forward packets to a central network server." },
    { topic: "radio", q: "What is 6LoWPAN for?", a: "Carrying IPv6 over IEEE 802.15.4 links, using header compression and fragmentation to fit IPv6 into small frames." },
    { topic: "wsn", q: "What is the sink in a wireless sensor network?", a: "The node (often a base station) where sensor data is collected and forwarded to the outside world." },
    { topic: "wsn", q: "What is duty cycling?", a: "Keeping the radio/MCU asleep most of the time and waking periodically, to save energy. The duty cycle is the fraction of time the node is active." },
    { topic: "arch", q: "Why process data at the edge instead of the cloud?", a: "Lower latency, less bandwidth use, continued operation when the connection drops, and better privacy because raw data stays local." }
  ],

  quiz: [
    { topic: "protocols", q: "Which MQTT QoS level guarantees exactly-once delivery?", options: ["QoS 0", "QoS 1", "QoS 2", "QoS 3"], answer: 2, explain: "QoS 2 uses a four-step handshake (PUBLISH, PUBREC, PUBREL, PUBCOMP). There is no QoS 3." },
    { topic: "protocols", q: "CoAP normally runs over which transport protocol?", options: ["TCP", "UDP", "SCTP", "QUIC"], answer: 1, explain: "CoAP is designed for constrained networks and runs over UDP, adding its own optional reliability." },
    { topic: "protocols", q: "In MQTT, who delivers a published message to subscribers?", options: ["The publisher directly", "The broker", "A DNS server", "The gateway's firmware"], answer: 1, explain: "Publishers and subscribers never talk directly; the broker routes messages by topic." },
    { topic: "radio", q: "Which technology is designed for kilometre-range, very low data rate links?", options: ["Bluetooth Low Energy", "Wi-Fi", "LoRaWAN", "NFC"], answer: 2, explain: "LoRaWAN trades data rate for range and low power." },
    { topic: "radio", q: "Which Zigbee device role usually sleeps most of the time?", options: ["Coordinator", "Router", "End device", "Trust center"], answer: 2, explain: "End devices do not route traffic, so they can sleep and save battery." },
    { topic: "wsn", q: "What is the main purpose of duty cycling in sensor nodes?", options: ["Increase data rate", "Save energy", "Encrypt traffic", "Extend radio range"], answer: 1, explain: "The radio is usually the biggest energy consumer, so keeping it off most of the time extends battery life." }
  ]
};

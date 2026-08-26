# constellation-game
A browser-based space game where a jetpack-wearing cat collects stars to draw constellations — paired with a reinforcement learning agent trained to play the game itself, then deployed to run live in the browser.

[I will add demo here later]

---

## Concept

Guide a cat through zero-gravity space, using jetpack thrust to collect stars in the right order and complete constellations (Ursa Minor, Orion, and more). Manage fuel, dodge space debris and nebula clouds, and chart your way across the sky.

Once the game is playable, a custom-trained RL agent learns to fly the same course — toggle "AI mode" to watch it navigate the constellation on its own, running entirely client-side.

## Tech Stack

| Layer | Tech |
|---|---|
| Game engine / rendering | HTML5 Canvas, JavaScript |
| RL environment & training | Python, [Gymnasium](https://gymnasium.farama.org/), [Stable-Baselines3](https://stable-baselines3.readthedocs.io/) (PPO) |
| Model deployment | ONNX Runtime Web *(or TensorFlow.js)* |
| Training visibility | TensorBoard |

## Project Status

🚧 Early development — building the core game mechanics first, RL training to follow.

- [ ] Jetpack physics (thrust, drift, fuel)
- [ ] Star collection & constellation completion logic
- [ ] Obstacles (debris, nebula clouds)
- [ ] Deploy playable MVP to GitHub Pages
- [ ] Custom Gymnasium environment mirroring game physics
- [ ] Train PPO agent on first constellation
- [ ] Export trained model to ONNX
- [ ] "AI mode" toggle running the model in-browser
- [ ] README case study write-up (state/action/reward design, results)

## Why this project

Built as a hands-on way to learn reinforcement learning end-to-end — from environment design through training to a real deployment target — rather than stopping at a notebook. The RL problem here is navigation-and-sequencing under a resource constraint (fuel), closer to real planning/pathfinding tasks than a simple avoidance demo.

## Running locally

*(instructions to be added once the game scaffold is up)*

## RL Environment Details

*(to be filled in once the custom Gymnasium environment is built: observation space, action space, reward shaping, training results)*

## License

MIT — see [LICENSE](LICENSE).
"use client";
import { useState } from "react";
import { Sprout, Droplets, Sun, Flame, Plus, Minus } from "lucide-react";

const stages = [
  [
    Sprout,
    "Pick the fruit",
    "A coffee bean is a seed. Most coffee cherries hold two, nestled flat sides together. When the fruit is ripe, growers harvest the cherries and sort them for quality.",
  ],
  [
    Droplets,
    "Choose a process",
    "For a washed coffee, producers remove the skin and pulp, then loosen and wash away the sticky layer around the seeds. For a natural coffee, they leave the fruit on while it dries.",
  ],
  [
    Sun,
    "Dry and mill",
    "Producers turn the cherries or washed seeds regularly so they dry evenly. Once dry, a mill removes the remaining husk or papery covering. The unroasted seeds are called green coffee.",
  ],
  [
    Flame,
    "Roast the beans",
    "Heat turns green seeds brown and develops the aromas you smell when you open a bag. A lighter roast can bring out floral notes. A darker roast often tastes toastier and more bittersweet.",
  ],
];
const recipes = [
  {
    name: "Pour-over",
    grind: "Medium",
    time: "3–4 min",
    bag: "Daybreak",
    intro:
      "Try this if you like a clear, delicate cup. A paper filter catches fine particles and some of the coffee oils.",
    steps: (n) => [
      "Set a paper filter in a dripper over a mug or carafe. Rinse it with hot water, discard the rinse water and add the grounds.",
      "Pour " +
        30 * n +
        " g of hot water just off the boil over the grounds. Wait 30 seconds. The bubbles are carbon dioxide escaping as the coffee gets wet.",
      "Pour slowly in circles until the scale reads " +
        250 * n +
        " g of water in total. Let the last drops drain, lift off the dripper and swirl the coffee before serving.",
    ],
  },
  {
    name: "French press",
    grind: "Coarse",
    time: "4 min",
    bag: "Common Ground",
    intro:
      "Choose this for a fuller texture. The coffee steeps in the water and the metal mesh lets more oils reach your cup.",
    steps: (n) => [
      "Warm the press with hot water, empty it and add the coarsely ground coffee.",
      "Start a timer. Pour in " +
        250 * n +
        " g of hot water just off the boil. Stir gently to wet any dry patches, then rest the lid on top with the plunger up.",
      "At four minutes, press down slowly without forcing it. Pour all the coffee into cups or a carafe so it stops steeping.",
    ],
  },
];
export default function CoffeeSchool({ showCoffee }) {
  const [choice, choose] = useState(0),
    [cups, setCups] = useState(1);
  const recipe = recipes[choice];
  return (
    <div className="school" id="learn">
      <div className="schoolindex" aria-label="Coffee 101 sections">
        <strong>Coffee 101</strong>
        <a href="#origins">Origins</a>
        <a href="#process">Processing</a>
        <a href="#brew">Brewing</a>
        <a href="#taste">Tasting</a>
      </div>
      <section className="spread" id="origins">
        <img
          src="/cherries.webp"
          loading="lazy"
          alt="Ripe red coffee cherries on a branch above a misty hillside"
        />
        <div className="reading">
          <span className="eyebrow">Coffee origins</span>
          <h2>
            It starts with <em>a cherry.</em>
          </h2>
          <p>
            Long before anyone poured a latte, wild Arabica coffee grew in the
            highland forests of Ethiopia. A story tells of a herder named Kaldi
            who saw his goats dancing after eating red coffee cherries. It’s a
            great story, though nobody knows who brewed the first cup.
          </p>
          <p>
            Across the Red Sea, people in Yemen were growing coffee by the
            1400s. The port of Mocha became a center of the coffee trade. That’s
            where the name on today’s café menus comes from.
          </p>
          <p>
            By the 1500s, people were gathering in coffeehouses across the
            Middle East to trade news, hear music and play chess. Meeting a
            friend over coffee has a long history.
          </p>
          <button className="link" onClick={() => showCoffee("Daybreak")}>
            Explore Daybreak from Ethiopia
          </button>
        </div>
      </section>
      <section className="process" id="process">
        <div className="eyebrow">At the farm and roastery</div>
        <h2>How fruit becomes coffee</h2>
        <div className="stages">
          {stages.map(([Icon, name, body]) => (
            <article key={name}>
              <Icon aria-hidden="true" size={34} strokeWidth={1.5} />
              <h3>{name}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <details>
          <summary>What does “honey process” mean?</summary>
          <p>
            The producer strips away the cherry skin but lets some of the sticky
            fruit layer dry on the seed. The name comes from that honey-like
            texture. No honey needs to be added.
          </p>
        </details>
      </section>
      <section id="brew" className="brewlesson">
        <div>
          <div className="eyebrow">Home brewing</div>
          <h2>
            Brew it <em>your way.</em>
          </h2>
          <p>
            Pick your brewer and the number of cups. We use 15 g of coffee per
            250 g of water as a starting point. The grounds absorb some water,
            so a little less ends up in the cup.
          </p>
          <div className="tabs" role="group" aria-label="Brewing method">
            {recipes.map((r, i) => (
              <button
                key={r.name}
                className={choice === i ? "on" : ""}
                aria-pressed={choice === i}
                onClick={() => choose(i)}
              >
                {r.name}
              </button>
            ))}
          </div>
          <div className="counter">
            <button
              aria-label="Fewer cups"
              disabled={cups <= 1}
              onClick={() => setCups(cups - 1)}
            >
              <Minus size={18} />
            </button>
            <strong>
              {cups} {cups === 1 ? "cup" : "cups"}
            </strong>
            <button
              aria-label="More cups"
              disabled={cups >= 4}
              onClick={() => setCups(cups + 1)}
            >
              <Plus size={18} />
            </button>
          </div>
          <p className="fine">
            Check your brewer’s capacity. Split larger quantities into batches
            if needed.
          </p>
        </div>
        <div className="recipe" aria-live="polite">
          <h3>{recipe.name}</h3>
          <p>{recipe.intro}</p>
          <dl>
            {[
              ["Coffee", 15 * cups + " g"],
              ["Water", 250 * cups + " g"],
              ["Grind", recipe.grind],
              ["Brew time", recipe.time],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <ol>
            {recipe.steps(cups).map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <button className="link" onClick={() => showCoffee(recipe.bag)}>
            Try {recipe.bag} with this recipe
          </button>
        </div>
      </section>
      <section className="spread taste" id="taste">
        <div className="reading">
          <div className="eyebrow">A tasting at home</div>
          <h2>
            What’s in <em>a sip?</em>
          </h2>
          <p>
            Put two cups side by side. Brew a little Daybreak and Night Shift
            with the same method, dose and water. That gives you a fair way to
            compare the coffees.
          </p>
          <p>
            <b>Smell first.</b> Bring each cup close and take a gentle breath.
            Does one remind you of fresh fruit and the other of a warm brownie?
          </p>
          <p>
            <b>Take a small sip.</b> Let the coffee cool until it’s comfortable
            to drink. Try a sip before adding anything. Notice whether it feels
            light like tea or rich and velvety. What flavor stays after you
            swallow?
          </p>
          <p>
            <b>Come back a few minutes later.</b> See if Daybreak’s citrus or
            Night Shift’s cocoa is easier to pick out. Then try a splash of milk
            or a little sugar if you like. The best cup is the one you enjoy.
          </p>
          <div className="line wrap">
            <button className="outline" onClick={() => showCoffee("Daybreak")}>
              Daybreak
            </button>
            <button
              className="outline"
              onClick={() => showCoffee("Night Shift")}
            >
              Night Shift
            </button>
          </div>
        </div>
        <img
          src="/tasting.webp"
          alt="Two cups of black coffee side by side on a sunlit wooden table"
          loading="lazy"
        />
      </section>
      <section className="questions">
        <h2>At the coffee counter</h2>
        <details>
          <summary>Is there real peach or chocolate in my coffee?</summary>
          <p>
            Tasting notes describe familiar flavors that the coffee brings to
            mind. They aren’t an ingredient list. If ingredients matter to you,
            check the bag or ask the roaster.
          </p>
        </details>
        <details>
          <summary>Why does my cup taste sour or bitter?</summary>
          <p>
            If a cup tastes sharply sour and thin, try grinding a little finer
            next time. If it tastes harsh and drying, go a little coarser. Keep
            your dose and water the same so you can tell what changed.
          </p>
        </details>
        <details>
          <summary>How do I keep beans fresh after opening?</summary>
          <p>
            Seal the bag tightly or use an airtight container. Keep it in a
            cool, dry cupboard away from the stove and sunlight. Grind only what
            you need for each brew.
          </p>
        </details>
        <details>
          <summary>Where can I learn more?</summary>
          <p>
            Read the National Coffee Association’s guides to{" "}
            <a href="https://www.aboutcoffee.org/origins/history-of-coffee/">
              coffee history
            </a>
            ,{" "}
            <a href="https://www.aboutcoffee.org/beans/processes/">
              processing
            </a>{" "}
            and <a href="https://www.aboutcoffee.org/beans/roasts/">roasting</a>
            . For more brewing techniques, explore Blue Bottle’s{" "}
            <a href="https://bluebottlecoffee.com/brew-guides/pour-over">
              pour-over
            </a>{" "}
            and{" "}
            <a href="https://bluebottlecoffee.com/us/eng/brew-guides/french-press">
              French press
            </a>{" "}
            recipes.
          </p>
        </details>
      </section>
    </div>
  );
}

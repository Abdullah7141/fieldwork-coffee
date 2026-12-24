import { knowledge } from "./coffee.js";
const { products, questions } = knowledge;
const money = (n) => "$" + n;
const tokens = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
const docs = Object.entries(questions).flatMap(([intent, samples]) =>
  samples.map((s) => ({ intent, words: new Set(tokens(s)) })),
);
function classify(s) {
  const words = new Set(tokens(s));
  const weight = (w) =>
    Math.log(
      1 + docs.length / (1 + docs.filter((d) => d.words.has(w)).length),
    ) ** 2;
  let best = "",
    score = 0.23;
  for (const d of docs) {
    let hit = 0,
      n = 0,
      m = 0;
    for (const w of words) {
      n += weight(w);
      if (d.words.has(w)) hit += weight(w);
    }
    for (const w of d.words) m += weight(w);
    const similarity = hit / Math.sqrt(n * m);
    if (similarity > score) {
      best = d.intent;
      score = similarity;
    }
  }
  return best;
}
const flavorWords = [
  /\b(light|bright|fruity|fruit|citrus|peach|honey|pour.?over|floral|black|filter|v60)\b/,
  /\b(medium|balanced|smooth|milk|milky|caramel|almond|drip|mild|mellow|sweet|latte|cappuccino|creamy|chocolate|chocolatey|chocolaty|beginner)\b/,
  /\b(dark|bold|strong|espresso|walnut|molasses|full.bodied|intense|robust|ristretto)\b/,
];
// Correct a single insertion, deletion, substitution or transposition in catalog terms.
const vocabulary = [
  ...new Set(
    tokens(
      products
        .map((p) => [p.name, p.method, p.notes, p.roast, p.origin].join(" "))
        .join(" ") +
        " coffee chocolate fruity recommend products prices budget cheapest milk strong espresso servings cups",
    ),
  ),
].filter((w) => w.length >= 4);
function normalize(input) {
  return input.toLowerCase().replace(/[a-z]+/g, (word) => {
    if (word.length < 4 || vocabulary.includes(word)) return word;
    return (
      vocabulary.find((term) => {
        if (term[0] !== word[0] || Math.abs(term.length - word.length) > 1)
          return false;
        let i = 0;
        while (i < word.length && term[i] === word[i]) i++;
        if (term.length === word.length)
          return (
            word.slice(i + 1) === term.slice(i + 1) ||
            (term[i] === word[i + 1] &&
              term[i + 1] === word[i] &&
              term.slice(i + 2) === word.slice(i + 2))
          );
        return term.length > word.length
          ? term.slice(i + 1) === word.slice(i)
          : term.slice(i) === word.slice(i + 1);
      }) || word
    );
  });
}
const quantityWords = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  twenty: 20,
  thirty: 30,
  forty: 40,
};
export function conversation() {
  let selected = null,
    limit = null,
    strict = false,
    perBag = false,
    cups = null,
    waiting = "",
    preferences = [],
    avoid = [];
  const bags = (p) => Math.ceil(((cups || 1) * 15) / p.grams);
  const cost = (p) => p.price * bags(p);
  const unitCost = (p) => (perBag ? p.price : cost(p));
  const fits = (p) =>
    limit === null || (strict ? unitCost(p) < limit : unitCost(p) <= limit);
  function answer(text, product = null, next = "") {
    waiting = next;
    return { text, product, qty: product && fits(product) ? bags(product) : 0 };
  }
  return function reply(input, out = []) {
    const s = normalize(input)
      .replace(/[’‘]/g, "'")
      .replace(
        /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty)\b/g,
        (w) => quantityWords[w],
      );
    if (/start over|reset|forget everything/.test(s)) {
      selected = null;
      limit = null;
      cups = null;
      preferences = [];
      avoid = [];
      return answer("Of course. Who are we picking coffee for this time?");
    }
    const named = products.filter((p) =>
      [s, input.toLowerCase()].some(
        (v) =>
          v.includes(p.name.toLowerCase()) ||
          v.includes(p.origin.toLowerCase()),
      ),
    );
    const ordinal = s.match(
      /^(?:the )?(first|second|third|fourth|fifth|sixth|seventh|eighth|[1-8])(?: one| 1)?[.!]?$/,
    );
    if (waiting === "catalog" && ordinal)
      named.push(
        products[
          {
            first: 0,
            second: 1,
            third: 2,
            fourth: 3,
            fifth: 4,
            sixth: 5,
            seventh: 6,
            eighth: 7,
            4: 3,
            5: 4,
            6: 5,
            7: 6,
            8: 7,
            1: 0,
            2: 1,
            3: 2,
          }[ordinal[1]]
        ],
      );
    const amount =
      s.match(
        /(?:\$\s*|(?:under|below|budget(?: is| of)?|up to|less than|maximum|max)\s*\$?)(\d+(?:\.\d+)?)/,
      ) || s.match(/(\d+(?:\.\d+)?)\s*(?:dollars|bucks)/);
    const count = s.match(/(\d+)\s*(?:cups?|servings?|guests?|friends|people)/);
    const bare = /^\d+$/.test(s.trim()) ? Number(s) : null;
    const previous = selected;
    if (/no budget|any price|ignore (?:the |my )?budget/.test(s)) limit = null;
    if (amount || (waiting === "budget" && bare !== null)) {
      limit = Number(amount?.[1] ?? bare);
      strict = /under|below|less than/.test(s);
      perBag = /per bag|a bag|each/.test(s);
    }
    if (count || (waiting === "cups" && bare !== null)) {
      cups = Number(count?.[1] ?? bare);
      if (!Number.isSafeInteger(cups) || cups < 1) {
        cups = null;
        return answer(
          "How many whole cups are you planning to serve?",
          null,
          "cups",
        );
      }
    }
    const negative =
      /\b(?:not|avoid|hate|dislike|without|don't (?:like|want)|nothing|too)\s+(?:anything |something |too |very |a |bit )?(?:dark|light|medium|strong|bitter|bold|fruity|milky|sweet|intense)/g;
    const rejected = s.match(negative) || [];
    const positive = s.replace(negative, " ");
    const signals = products.filter(
      (p, i) =>
        flavorWords[["Light", "Medium", "Dark"].indexOf(p.roast)].test(
          positive,
        ) ||
        p.notes
          .toLowerCase()
          .split(" · ")
          .some((n) => positive.includes(n)),
    );
    if (signals.length) preferences = signals;
    for (const phrase of rejected) {
      const exclusions = products.filter(
        (p, i) =>
          flavorWords[["Light", "Medium", "Dark"].indexOf(p.roast)].test(
            phrase,
          ) ||
          (p.roast === "Dark" && phrase.includes("bitter")),
      );
      avoid = [...new Set([...avoid, ...exclusions])];
    }
    if (signals.length) avoid = avoid.filter((p) => !signals.includes(p));
    const eligible = products.filter(
      (p, i) => !avoid.includes(p) && !out.includes(i),
    );
    if (!eligible.length)
      return answer("No available coffee matches all those preferences.");
    if (named.some((p) => !eligible.includes(p)))
      return answer(
        "That roast is unavailable or excluded. Try a different coffee.",
      );
    const byCost = (a, b) => cost(a) - cost(b);
    const affordable = eligible.filter(fits);
    const ranked = [...affordable].sort(
      (a, b) =>
        Number(preferences.includes(b)) - Number(preferences.includes(a)) ||
        byCost(a, b),
    );
    const intent = classify(s);
    const catalog = () =>
      products
        .map(
          (p, i) =>
            i +
            1 +
            ". " +
            p.name +
            " — " +
            p.roast.toLowerCase() +
            " roast, " +
            money(p.price) +
            " / " +
            p.grams +
            " g",
        )
        .join("\n");
    if (/(?:₹|\binr\b|rupees?|euros?|£|€)/.test(s))
      return answer(
        "Prices here are in US dollars. Daybreak starts at $14. What dollar amount should I use?",
        null,
        "budget",
      );
    if (/^(?:yes|yeah|yep|sure|no|nope)[.! ]*$/.test(s) && waiting === "decaf")
      return answer(
        /^(yes|yeah|yep|sure)/.test(s)
          ? "There’s no confirmed decaf option in this collection."
          : "Here are the eight listed coffees.\n" + catalog(),
        null,
        "catalog",
      );
    if (/decaf|decaffeinated/.test(s))
      return answer(
        "None of the eight coffees is listed as decaf. Is decaf essential for you?",
        null,
        "decaf",
      );
    if (
      !amount &&
      !count &&
      !named.length &&
      !signals.length &&
      /\b(list|menu|catalog|selection|options|sell|carry|available|have you got)\b|what (?:do you have|are (?:your|the) (?:coffees|products|prices))|show me (?:the |your |all )?(?:products|coffees)|\bprices\b/.test(
        s,
      )
    )
      return answer(
        "Here’s the collection.\n" + catalog() + "\nWhich one caught your eye?",
        null,
        "catalog",
      );
    if (
      /shipping|deliver|returns?|allerg|nut.free|gluten|organic|in stock/.test(
        s,
      )
    )
      return answer(
        "The catalog only lists flavor, origin, brewing style, size and price. I don’t have verified information about that detail.",
      );
    if (/compare|difference between/.test(s) && !/roast levels/.test(s)) {
      const pair =
        named.length === 1 && previous && previous !== named[0]
          ? [previous, named[0]]
          : named.length > 1
            ? named
            : products;
      return answer(
        pair
          .map(
            (p) =>
              p.name +
              " has " +
              p.notes.toLowerCase().replaceAll(" · ", ", ") +
              " notes. It costs " +
              money(p.price) +
              " for " +
              p.grams +
              " g.",
          )
          .join("\n\n"),
      );
    }
    if (
      !amount &&
      !count &&
      /how many cups|cups (?:can|does)|servings per/.test(s) &&
      /bag|make|it/.test(s)
    ) {
      if (named.length) selected = named[0];
      return selected
        ? answer(
            "One " +
              selected.grams +
              " g bag of " +
              selected.name +
              " makes about " +
              Math.floor(selected.grams / 15) +
              " cups at 15 g per cup.",
            selected,
          )
        : answer(
            "Which coffee are you looking at? Light and medium roasts come in 250 g bags, and dark roasts come in 500 g bags.",
          );
    }
    if (
      !count &&
      !amount &&
      !/recommend|looking|do you have|what do you sell/.test(s) &&
      (intent === "brew" || /brew (?:it|this)|make it/.test(s)) &&
      !signals.length
    ) {
      const p = named[0] || selected;
      if (p) selected = p;
      return answer(
        p && p.method === "Espresso"
          ? "For " +
              p.name +
              " espresso, try 18 g of finely ground coffee for a 36 g shot. Adjust the grind to taste."
          : "For a filter brew, start with 15 g of ground coffee per 250 ml of water. Grind a little finer for a stronger extraction.",
        p,
      );
    }
    const subject = named[0] || selected;
    if (subject && !amount && !count) {
      if (/where.*from|origin|grown/.test(s)) {
        selected = subject;
        return answer(
          subject.name + " comes from " + subject.origin + ".",
          subject,
        );
      }
      if (/how much (?:is|does).*cost|how much is|price|cost of/.test(s)) {
        selected = subject;
        return answer(
          subject.name +
            " costs " +
            money(subject.price) +
            " per " +
            subject.grams +
            " g bag.",
          subject,
        );
      }
    }
    if (intent === "roast" && /mean|level|what is|what.s a/.test(s))
      return answer(
        "Light roasts bring fruitier flavors forward. Medium roasts lean sweeter and rounder, and dark roasts taste deeper and more roasted. How do you usually drink yours?",
      );
    if (
      !count &&
      cups === null &&
      (intent === "quantity" || /how many bags|how much .*need/.test(s)) &&
      !amount
    ) {
      if (named.length) selected = named[0];
      return answer(
        "How many cups are you making? I’ll work out whole bags at 15 g per cup.",
        null,
        "cups",
      );
    }
    if (
      !amount &&
      /shop by budget|on a budget|tight budget/.test(s) &&
      !signals.length &&
      !cups
    )
      return answer(
        "How much would you like to spend altogether?",
        null,
        "budget",
      );
    const cheaper =
      /cheaper|less expensive|lowest price|cheapest|affordable/.test(s);
    const another = /another|something else|other option|alternative/.test(s);
    const detail =
      /origin|where.*from|about|taste|notes|size|why|explain|tell me more|what.s it like|price|how much is/.test(
        s,
      );
    const wantsPick =
      intent === "find" ||
      /recommend|suggest|best|surprise me|not sure|don.t know|anything|morning|everyday|daily|regular coffee|just (?:a )?coffee|you (?:pick|choose)/.test(
        s,
      );
    const update =
      wantsPick ||
      amount ||
      count ||
      signals.length ||
      rejected.length ||
      bare !== null ||
      named.length ||
      cheaper ||
      another;
    if (!update && !(selected && detail)) {
      if (
        detail ||
        intent === "explain" ||
        intent === "compare" ||
        intent === "budget"
      )
        return answer(
          catalog() + "\nWhich bag would you like a closer look at?",
          null,
          "catalog",
        );
      if (intent === "greet")
        return answer(
          "Hello! Our eight coffees run from $14 to $22. Here’s what’s on the shelf.\n" +
            catalog(),
          null,
          "catalog",
        );
      if (/thank/.test(s)) return answer("You’re welcome. Enjoy your brew!");
      if (/gift|present/.test(s))
        return answer(
          "Do they usually drink their coffee black or with milk? That will help me pick a bag they’ll enjoy.",
        );
      if (/brunch|party|event|office|crowd/.test(s))
        return answer(
          "How many cups are you planning to serve? I can size the order and keep an eye on the total.",
          null,
          "cups",
        );
      if (waiting === "catalog")
        return {
          ...answer(
            "Tap a coffee below and I’ll show its flavor, origin and bag size.",
            null,
            "catalog",
          ),
          options: products.map((p) => p.name),
        };
      return {
        ...answer(
          "I couldn’t match “" +
            input.trim().slice(0, 70) +
            "” to the coffee catalog. Pick a bag to explore, or tell me how many cups you need.",
          null,
          "catalog",
        ),
        options: products.map((p) => p.name),
      };
    }
    if (!ranked.length) {
      const lowest = [...eligible].sort((a, b) => unitCost(a) - unitCost(b))[0];
      return answer(
        lowest
          ? "The lowest matching option is " +
              lowest.name +
              " at " +
              money(unitCost(lowest)) +
              (perBag
                ? " per bag"
                : cups
                  ? " for " + cups + " cups"
                  : " for one bag") +
              ". That falls outside your budget. What would you like to adjust?"
          : "Those preferences rule out all eight coffees. Which flavor would you be open to?",
      );
    }
    let pick =
      named.find(fits) ||
      (!another &&
      !cheaper &&
      selected &&
      ranked.includes(selected) &&
      (!signals.length || signals.includes(selected))
        ? selected
        : ranked[0]);
    if (another || cheaper) {
      const options = affordable
        .filter((p) => !previous || p !== previous)
        .sort(byCost);
      pick = cheaper
        ? previous
          ? options.find((p) => cost(p) < cost(previous))
          : [...affordable].sort(byCost)[0]
        : options[0];
      if (!pick && !previous) return answer("Try a different budget.");
      if (!pick)
        return answer(
          "You already have the lowest-priced match for this order: " +
            previous.name +
            " at " +
            money(cost(previous)) +
            ".",
          previous,
        );
    }
    selected = pick;
    const notes = pick.notes.toLowerCase().replaceAll(" · ", ", ");
    let text = pick.name + " would be my pick. " + pick.description;
    if (detail || named.length)
      text =
        pick.name +
        " is a " +
        pick.roast.toLowerCase() +
        " roast from " +
        pick.origin +
        " with notes of " +
        notes +
        ". It suits " +
        pick.method.toLowerCase() +
        " brewing.";
    if (
      !detail &&
      preferences.length &&
      !preferences.includes(pick) &&
      !named.length
    )
      text =
        "The closest fit within your constraints is " +
        pick.name +
        ". " +
        pick.description;
    if (cups) {
      const n = bags(pick);
      text +=
        " For " +
        cups +
        " cups at 15 g each, you need " +
        cups * 15 +
        " g. " +
        (n === 1 ? "One bag covers it" : n + " bags cover it") +
        " for " +
        money(cost(pick)) +
        " total.";
    }
    if (!fits(pick)) text += " That is outside your current budget.";
    if (!cups && limit !== null && fits(pick))
      text += " At " + money(pick.price) + ", it fits your budget.";
    return answer(text, pick);
  };
}

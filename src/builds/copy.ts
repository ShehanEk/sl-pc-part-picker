/**
 * The written part of each build page: who it is for, why the parts were
 * chosen, what to upgrade first.
 *
 * Written per tier, not templated, because the same paragraph with the numbers
 * swapped reads as a doorway page to a search engine and as filler to a person.
 * Kept free of prices: those change nightly and come from the data. Review when
 * the ranked lists in tiers.ts change.
 */

export type TierCopy = {
  /** One sentence under the heading. */
  lead: string
  sections: { heading: string; body: string }[]
}

export const TIER_COPY: Record<string, TierCopy> = {
  'gaming-pc-under-300000': {
    lead: 'The cheapest PC that plays current games properly, at 1080p with sensible settings.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'A first gaming PC, or a replacement for a laptop that can no longer keep up. It suits popular online games like Valorant, Fortnite, CS2 and Dota 2 at high frame rates, and newer single-player games at medium settings on a 1080p monitor.',
      },
      {
        heading: 'Why DDR4 and an AM4 processor',
        body: 'Memory is the most expensive part of a cheap build right now, and DDR4 costs about half as much as DDR5 for the same 16GB. The AM4 platform is older, but its six-core Ryzen processors are still quick enough that the graphics card, not the processor, sets the limit in games. The money saved goes into the card.',
      },
      {
        heading: 'What to upgrade first',
        body: 'The graphics card. The power supply is sized with headroom for a step-up card later. Storage comes next: a second drive is cheap and easy to add when the first one fills up.',
      },
    ],
  },
  'gaming-pc-under-400000': {
    lead: 'A 1080p gaming PC on the current AM5 platform, with room to upgrade for years.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Someone who wants new games at 1080p with high settings, and a PC they can keep upgrading. The AM5 socket takes the next generations of Ryzen processors, so the board and memory carry over when the processor is replaced.',
      },
      {
        heading: 'Why 16GB of memory, not 32GB',
        body: 'Memory prices are very high, and 32GB of DDR5 would take a large share of this budget. 16GB runs games well today. Most boards here have a free pair of slots, so adding memory later is easy once prices fall.',
      },
      {
        heading: 'What to upgrade first',
        body: 'The graphics card. An 8GB card is the main limit at this price, and a 16GB card, as in the Rs 500,000 build, makes 1440p realistic. The power supply is chosen with that upgrade in mind.',
      },
    ],
  },
  'gaming-pc-under-500000': {
    lead: 'The point where 1440p gaming becomes comfortable: a 16GB graphics card on AM5.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Gamers with a 1440p monitor, or who plan to buy one, and anyone who keeps a PC for five years or more. The 16GB of video memory on the card is what separates this build from the cheaper ones: new games increasingly need more than 8GB at higher settings.',
      },
      {
        heading: 'Where the extra money goes',
        body: 'Almost all of it goes into the graphics card. The processor stays a six-core Ryzen, which is enough to keep a card of this class busy. Spending more on the processor at this budget would show up in benchmarks, but much less in games.',
      },
      {
        heading: 'What to upgrade first',
        body: 'Memory, from 16GB to 32GB, once DDR5 prices come down. After that, a larger drive: big games take 100GB or more each.',
      },
    ],
  },
  'gaming-pc-under-850000': {
    lead: 'High settings at 1440p, with a gaming-focused X3D processor and 32GB of memory.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Gamers who want high frame rates at 1440p, including fast competitive play on a high-refresh monitor, and people who stream or record while they play. The 32GB of memory leaves room for a browser, voice chat and streaming software alongside a game.',
      },
      {
        heading: 'Why an X3D processor',
        body: 'AMD’s X3D chips carry extra cache that games in particular benefit from. At this budget the graphics card is fast enough that the processor starts to matter, which is where the X3D pays off.',
      },
      {
        heading: 'Cooling and power',
        body: 'The processor does not come with a cooler, so the build includes an air cooler. The power supply is larger than the parts need today, which keeps it quiet and leaves room for a faster card later.',
      },
    ],
  },
  'gaming-pc-under-1400000': {
    lead: 'A 4K gaming PC: the fastest gaming processor with a top-tier graphics card.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Gamers with a 4K monitor or a high-refresh 1440p one, who want high settings without compromise. It also handles video editing and 3D work well, thanks to the fast processor and 32GB of memory.',
      },
      {
        heading: 'Why not the most expensive card',
        body: 'The very top card costs well over twice as much again for a smaller step in speed. At this budget the money is better spent on a balanced build: the best gaming processor, plenty of memory and a large, fast drive.',
      },
      {
        heading: 'Before you buy',
        body: 'Cards of this class are long. Check the card fits the case: card length is sometimes listed, but case clearance rarely is, so we cannot check it for you. Ask the shop if you are unsure.',
      },
    ],
  },
  'office-pc-under-150000': {
    lead: 'A reliable desktop for documents, browsing, video calls and school work.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Offices, students and home use: Microsoft Office or Google Docs, many browser tabs, Zoom or Teams calls and video streaming. It is not meant for modern games.',
      },
      {
        heading: 'Why there is no graphics card',
        body: 'The processor has graphics built in, which drive one or two monitors comfortably for office work and video. Leaving out a card saves a large share of the price and some electricity.',
      },
      {
        heading: 'What matters most',
        body: 'The SSD. An NVMe drive is what makes a PC feel fast: it starts in seconds and opens programs instantly. 16GB of memory keeps it smooth with many tabs open.',
      },
    ],
  },
  'office-pc-under-225000': {
    lead: 'A faster home and office PC on the current AM5 platform, fine for light photo editing.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Home offices and small businesses that want a PC to last, and anyone who edits photos or simple videos. The newer processor’s built-in graphics are noticeably quicker than older ones and handle light games at low settings.',
      },
      {
        heading: 'Room to grow',
        body: 'Because it is on AM5, a graphics card can be added later to turn it into a gaming PC, and the processor can be upgraded without changing the board.',
      },
      {
        heading: 'Why DDR5',
        body: 'Built-in graphics share the system memory, so faster DDR5 makes them noticeably quicker. It costs more than DDR4, which is why the cheaper office build stays on DDR4.',
      },
    ],
  },
  'office-pc-under-350000': {
    lead: 'A powerful desktop for heavy multitasking, large spreadsheets and photo and video work.',
    sections: [
      {
        heading: 'Who it is for',
        body: 'Accountants with large spreadsheets, developers, and anyone who works with photos or video without needing a graphics card. Eight cores and 32GB of memory keep many programs open at once without slowing down.',
      },
      {
        heading: 'The strongest built-in graphics',
        body: 'The processor carries AMD’s fastest built-in graphics, enough for video editing timelines and older or lighter games. A separate card can still be added later.',
      },
      {
        heading: 'Cooling',
        body: 'This processor does not come with a cooler, so the build includes an air cooler, which also keeps the PC quieter under load.',
      },
    ],
  },
}

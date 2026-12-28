import katex from "katex";
import texmath from "markdown-it-texmath";
import { feedPlugin } from "@11ty/eleventy-plugin-rss";

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({
    "assets/": "/",
    "node_modules/katex/dist/katex.min.css": "css/katex.min.css",
    "node_modules/katex/dist/fonts": "css/fonts",
  });

  eleventyConfig.amendLibrary("md", (mdLib) => {
    mdLib.use(texmath, {
      engine: katex,
      delimiters: "dollars",
      katexOptions: {
        throwOnError: false,
      },
    });
  });

  eleventyConfig.addPlugin(feedPlugin, {
    type: "atom",
    outputPath: "/feed.xml",
    collection: {
      name: "posts",
      limit: 20,
      sort: "descending",
    },
    metadata: {
      language: "en",
      title: "Katsuragi's Blog",
      subtitle: "Notes, exercises, writing, and guides.",
      base: "https://blog.katsuragi.club/",
      author: {
        name: "Katsuragi",
        email: "ra11n@foxmail.com",
      },
    },
  });

  eleventyConfig.addFilter("dateFmt", (dateObj) => {
    return new Date(dateObj).toISOString().slice(0, 10);
  });

  eleventyConfig.addCollection("posts", (api) => {
    return api.getFilteredByGlob("src/posts/**/*.md").reverse();
  });

  eleventyConfig.addCollection("postsByCategory", (api) => {
    const map = {};
    for (const post of api.getFilteredByGlob("src/posts/**/*.md").reverse()) {
      const raw = post.data.categories;
      let cats;
	    if (Array.isArray(raw)) {
		    cats = raw;
	    }
	    else if (raw) {
		    cats = [raw];
	    } else {
		    cats = ["Uncategorized"];
	    }
      for (const cat of cats) {
        if (!map[cat]) map[cat] = [];
        map[cat].push(post);
      }
    }
    return Object.entries(map).map(([name, posts]) => ({ name, posts }));
  });
}

export const config = {
  dir: {
    input: "src",
    output: "_site",
    includes: "_includes",
  },
  markdownTemplateEngine: false,
  htmlTemplateEngine: "njk",
};

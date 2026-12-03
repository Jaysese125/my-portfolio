# JAYFIELD / CJS Portfolio

An industrial-editorial style personal portfolio for Christian Jay Sese. Built from scratch using Vanilla JavaScript, CSS3, and Supabase. 

This project features a custom **Inline Content Management System (CMS)** that allows the site owner to log in securely and edit all text, images, links, and projects directly on the live webpage without touching any code.

## 🚀 Tech Stack
*   **Frontend**: HTML5, CSS3 (Custom design system), Vanilla JavaScript (ES6+)
*   **Backend & Database**: Supabase (PostgreSQL)
*   **Authentication**: Supabase Auth (Email/Password)
*   **Storage**: Supabase Storage (for project images and resume PDFs)
*   **Hosting**: GitHub Pages

## ✨ Key Features
*   **Inline CMS**: Click "Log In" in the hidden navigation rail to access admin mode. Click "Edit" on any section to update text, upload images, or add new projects/skills in real-time.
*   **3D Interactive Slider**: A custom-built, vanilla JS project viewer with 3D rotation, typewriter text effects, and dynamic progress bars.
*   **Dynamic Routing & Sorting**: Projects and skills are fetched from a PostgreSQL database and can be manually sorted using a custom "Sort Order" priority.
*   **Security**: Full Row Level Security (RLS) configured in Supabase. The public can only `SELECT` (read) data, while only authenticated admin accounts can `INSERT`, `UPDATE`, or `DELETE`.
*   **Responsive & Accessible**: Fluid layouts with `clamp()`, mobile-specific navigation rails, reduced-motion media queries, and semantic HTML.

## 🛠️ Local Development
If you want to clone this repository and run it locally:

1. Clone the repo:
   ```bash
   git clone https://github.com/Jaysese125/my-portfolio.git
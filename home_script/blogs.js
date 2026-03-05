        // --- Blog Content Data ---
        const blogPosts = [
            // 0: Welcome Post
            `<h2>Welcome to Bléum Nails by Micah</h2>
             <p>Bléum Nails began with a simple love for nails and the joy of creating something beautiful with my hands. What started as practice sets and late-night learning slowly turned into a passion—and now, a growing home-based nail studio.</p>
             <p>At Bléum Nails, I believe nails are more than just an add-on. They’re a form of self-expression, confidence, and self-care. Every set I create is done with intention—from proper nail prep to carefully chosen designs that suit your lifestyle and personality.</p>
             <br>
             <h3>Why Bléum Nails?</h3>
             <p>Bléum comes from the idea of blooming—growing into your own style, embracing simplicity, and feeling beautiful in your own way. Whether you love minimal, clean sets or soft, elegant designs, Bléum Nails is a safe space for you to feel relaxed and taken care of.</p>
             <br>
             <h3>What You Can Expect</h3>
             <ul>
                <li>Clean and careful nail preparation</li>
                <li>Quality products suited for nail health</li>
                <li>Designs that focus on elegance, balance, and wearability</li>
                <li>A calm, friendly, home-based environment</li>
             </ul>
             <p>I value quality over rushing. Every appointment is handled with patience and care because your nails deserve attention—not shortcuts.</p>`,

            // 1: Aftercare Guide
            `<h2>How to Make Your Gel Nails Last Longer</h2>
             <p>Getting your nails done is an investment—not just in beauty, but in self-care. To keep your gel nails looking fresh and lasting longer, aftercare is just as important as the application.</p>
             <p>Here are simple but effective tips to protect your nails and extend the life of your set:</p>
             <br>
             <ol>
                <li><strong>Don’t Use Your Nails as Tools:</strong> Using your nails to open cans, packages, or scrape things can cause immediate lifting or breakage. Treat them like jewels, not tools.</li>
                <li><strong>Apply Cuticle Oil Daily:</strong> Hydrated nails are flexible nails. Moisturizing your cuticles daily prevents the gel from becoming brittle and lifting.</li>
                <li><strong>Wear Gloves for Chores:</strong> Water and harsh cleaning chemicals can weaken the adhesive bond of the gel. Always wear gloves when washing dishes or cleaning.</li>
                <li><strong>Be Gentle in the First 24 Hours:</strong> Avoid extreme heat (like saunas) and long soaking immediately after your appointment to let the set fully settle.</li>
                <li><strong>Don’t Pick or Peel:</strong> If you experience lifting, do not peel it off! Peeling removes layers of your natural nail plate, causing damage and thinning.</li>
                <li><strong>Choose Proper Removal:</strong> Never rip off your extensions. Book a professional removal to keep your natural nails healthy and strong for your next set.</li>
             </ol>`,

            // 2: Why Soft Gel? (Added Professional Content)
            `<h2>Why Soft Gel? The Future of Nail Health</h2>
             <p>At Bléum Nails, we specialize in Soft Gel extensions, a modern alternative to traditional acrylics. But what exactly makes them different?</p>
             <br>
             <h3>Lightweight & Natural Feeling</h3>
             <p>Unlike hard gels or acrylics which can feel heavy on the nail plate, soft gel tips are made from a flexible, gel-based material. They move naturally with your hand, making them less prone to snapping from rigid impact.</p>
             <h3>No Dust, No Odor</h3>
             <p>Soft gel tips are pre-shaped and adhered using a gel bond. This means no strong monomer smells and significantly less dust during the application process, creating a cleaner and more pleasant environment.</p>
             <h3>Healthier Soak-Off Removal</h3>
             <p>One of the biggest advantages is the removal process. Soft gel can be soaked off with acetone, similar to gel polish. This minimizes the need for heavy filing on the natural nail, preserving your nail health over time.</p>`,

            // 3: Prep Matters (Added Professional Content)
            `<h2>The Bléum Standard: Why Prep Matters</h2>
             <p>Have you ever had nails pop off after just a few days? The culprit is almost always the preparation. At Bléum Nails, we dedicate a significant portion of your appointment time to "Prep."</p>
             <br>
             <h3>Detailed Cuticle Care</h3>
             <p>We perform a detailed, dry manicure (often called a structured or Russian-style manicure) to gently remove non-living tissue from the nail plate. This allows the gel to adhere directly to the nail, preventing air pockets that cause lifting.</p>
             <h3>Surface Texture</h3>
             <p>We gently buff the shine off the natural nail to create a textured surface for the base coat to grip onto, without thinning out your nail plate.</p>
             <h3>The Result</h3>
             <p>By prioritizing prep over speed, we ensure your nails not only look cleaner and more refined around the cuticles but also last for 3 to 4 weeks without issues.</p>`
        ];

        // --- Logic ---
        const modal = document.getElementById('blogModal');
        const modalBody = document.getElementById('modalBody');

        function openModal(index) {
            modalBody.innerHTML = blogPosts[index];
            modal.style.display = 'flex';
        }

        function closeModal() {
            modal.style.display = 'none';
        }

        window.onclick = function(event) {
            if (event.target == modal) {
                closeModal();
            }
        }

        // Mobile Menu
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        const navMenu = document.getElementById('navMenu');
        const icon = hamburgerBtn.querySelector('i');

        hamburgerBtn.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            if (navMenu.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-xmark');
            } else {
                icon.classList.remove('fa-xmark');
                icon.classList.add('fa-bars');
            }
        });
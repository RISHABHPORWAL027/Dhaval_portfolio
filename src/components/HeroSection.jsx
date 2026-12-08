import React from 'react';
import { motion } from 'framer-motion';
import './HeroSection.css';
import TypewriterText from './TypewriterText';
import MagneticButton from './MagneticButton';

const HeroSection = () => {
  return (
    <div className="hero-wrapper">
      <motion.section 
        className="hero-section container"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8 }}
      >
      <div className="hero-content">
        <h1 className="hero-heading">
          <TypewriterText text={"BUILDING\nAND MAKING."} loop={true} speed={70} delay={2200} />
        </h1>
        <p className="hero-label">FOUNDER / ARTIST / GUJARATI INDIE POP</p>
        <p className="hero-description">
          Dhaval Kothari is a founder and Gujarati Indie Pop artist working across culture, business and music.
        </p>
        <MagneticButton href="https://allbyplay.com/" text="Explore Our Projects" />
      </div>
      <div className="hero-image-container">
        <div className="hero-image-inner">
          <img 
            src="/founder/dhaval-4.jpg" 
            alt="Dhaval Kothari - Founder & Gujarati Indie Pop Artist" 
            className="hero-image"
            fetchPriority="high"
            decoding="async"
            width="662"
            height="992"
          />
        </div>
      </div>
    </motion.section>
    </div>
  );
};

export default HeroSection;

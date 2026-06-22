"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getUserName, isAuthenticated, apiGet } from "@/lib/api";
import styles from "./AiAvatarWidget.module.css";
import Image from "next/image";

type Message = {
  id: string;
  sender: "bot" | "user";
  text: string;
};

const LOGGED_OUT_OPTIONS = [
  { id: "what", label: "What is Uno Circle?", response: "Uno Circle is a premium CRM built exclusively for Indian real estate builders, developers, and brokers. We help you manage leads, projects, and inventory from a single dashboard." },
  { id: "who", label: "Who is this for?", response: "It's built for large-scale builders and solo brokers alike. If you want to automate follow-ups, track inventory, and stop losing leads, this is for you." },
  { id: "price", label: "How much does it cost?", response: "Our Starter plan begins at ₹2,999/mo, Pro at ₹7,999/mo, and Business at ₹18,999/mo. All plans include a 14-day free trial!" },
  { id: "demo", label: "How do I book a demo?", response: "You can book a free 30-minute personalised demo right here on this page! Just scroll to the 'Request a Free Demo' form or click 'Book a Free Demo' at the top." }
];

const LOGGED_IN_OPTIONS = [
  { id: "dashboard", label: "Take me to my dashboard", response: "Navigating to your dashboard..." },
  { id: "notifications", label: "Check my notifications", response: "Let me check that for you..." },
  { id: "help", label: "Help me with the CRM", response: "I'm still learning how to help with daily tasks, but our support team is available 24/7 if you need assistance!" },
  { id: "logout", label: "How do I log out?", response: "You can log out safely by clicking the 'Sign Out' button at the bottom of the left sidebar." }
];

export default function AiAvatarWidget() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [interactionState, setInteractionState] = useState<"main" | "followup" | "done" | "redirecting">("main");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [userName, setUserName] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let name = "";
    if (isAuthenticated()) {
      setIsLoggedIn(true);
      name = getUserName();
      setUserName(name);
    }

    const fetchAndSetGreeting = async () => {
      let count = 0;
      if (isAuthenticated()) {
        try {
          const res = await apiGet("/api/leads/api/notifications/");
          if (res.ok) {
            const data = await res.json();
            const items = Array.isArray(data) ? data : data.results || [];
            count = items.filter((n: any) => !n.is_read).length;
            setUnreadCount(count);
          }
        } catch (e) {
          // ignore
        }
      }

      let greetingText = `Hi${name ? ` ${name.split(" ")[0]}` : ""}! I'm UnoBot, your AI Assistant. How can I help you today?`;
      if (count > 0) {
         greetingText += ` By the way, you have ${count} unread notification${count > 1 ? 's' : ''}!`;
      }

      setMessages([{ id: "welcome", sender: "bot", text: greetingText }]);
    };

    fetchAndSetGreeting();
  }, []);

  useEffect(() => {
    // Show greeting bubble after 3 seconds if not already open
    const timer = setTimeout(() => {
      if (!isOpen) {
        setShowBubble(true);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleOptionClick = (option: typeof LOGGED_OUT_OPTIONS[0]) => {
    // Add user message
    const userMsg: Message = { id: Date.now().toString(), sender: "user", text: option.label };
    setMessages((prev) => [...prev, userMsg]);
    setInteractionState("redirecting");

    if (option.id === "price") {
      setTimeout(() => {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: "Taking you to our pricing page now..." };
        setMessages((prev) => [...prev, botMsg]);
        setTimeout(() => {
          router.push("/pricing");
          setIsOpen(false);
          setInteractionState("main");
        }, 1200);
      }, 400);
      return;
    }

    if (option.id === "demo") {
      setTimeout(() => {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: "Sure thing! Taking you to the booking form..." };
        setMessages((prev) => [...prev, botMsg]);
        setTimeout(() => {
          router.push("/#enquiry-form");
          setIsOpen(false);
          setInteractionState("main");
        }, 1200);
      }, 400);
      return;
    }

    if (option.id === "dashboard") {
      setTimeout(() => {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: "Taking you to your dashboard..." };
        setMessages((prev) => [...prev, botMsg]);
        setTimeout(() => {
          router.push("/dashboard");
          setIsOpen(false);
          setInteractionState("main");
        }, 1200);
      }, 400);
      return;
    }

    if (option.id === "notifications") {
      setTimeout(() => {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: `You currently have ${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}. Taking you to your notifications page...` };
        setMessages((prev) => [...prev, botMsg]);
        setTimeout(() => {
          router.push("/notifications");
          setIsOpen(false);
          setInteractionState("main");
        }, 1800);
      }, 400);
      return;
    }

    // Simulate bot thinking then reply
    setTimeout(() => {
      const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: option.response };
      setMessages((prev) => [...prev, botMsg]);

      // Ask follow-up question
      setTimeout(() => {
        const followupMsg: Message = { id: (Date.now() + 2).toString(), sender: "bot", text: "Do you want to know something else?" };
        setMessages((prev) => [...prev, followupMsg]);
        setInteractionState("followup");
      }, 800);
    }, 600);
  };

  const handleFollowupClick = (choice: "yes" | "no") => {
    const userMsg: Message = { id: Date.now().toString(), sender: "user", text: choice === "yes" ? "Yes, please." : "No, that's all." };
    setMessages((prev) => [...prev, userMsg]);
    setInteractionState("redirecting");

    setTimeout(() => {
      if (choice === "yes") {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: "What else would you like to know?" };
        setMessages((prev) => [...prev, botMsg]);
        setInteractionState("main");
      } else {
        const botMsg: Message = { id: (Date.now() + 1).toString(), sender: "bot", text: "Awesome! Thanks for dropping by. Have a great day! ✨" };
        setMessages((prev) => [...prev, botMsg]);
        setInteractionState("done");
      }
    }, 600);
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setShowBubble(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Chat Window */}
      {isOpen && (
        <div className={styles.chatWindow}>
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderInfo}>
              <div className={styles.headerAvatar}>
                <Image src="/unobot-v3.png" alt="UnoBot" width={36} height={36} className={styles.headerAvatarImg} />
              </div>
              <div>
                <h4 className={styles.headerTitle}>UnoBot</h4>
                <div className={styles.headerStatus}>
                  <div className={styles.statusDot} /> Online
                </div>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className={styles.closeBtn} aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className={styles.chatBody}>
            {messages.map((msg) => (
              <div key={msg.id} className={`${styles.message} ${msg.sender === "bot" ? styles.botMsg : styles.userMsg}`}>
                {msg.text}
              </div>
            ))}
            
            {/* Show options only if the last message is from the bot */}
            {messages[messages.length - 1].sender === "bot" && interactionState !== "redirecting" && interactionState !== "done" && (
              <div className={styles.optionsContainer}>
                {interactionState === "main" && (isLoggedIn ? LOGGED_IN_OPTIONS : LOGGED_OUT_OPTIONS).map((opt) => (
                  <button key={opt.id} onClick={() => handleOptionClick(opt)} className={styles.optionBtn}>
                    {opt.label}
                  </button>
                ))}
                {interactionState === "followup" && (
                  <div className={styles.followupOptions}>
                    <button onClick={() => handleFollowupClick("yes")} className={styles.optionBtn}>Yes, please.</button>
                    <button onClick={() => handleFollowupClick("no")} className={styles.optionBtn}>No, that's all.</button>
                  </div>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className={styles.chatFooter}>
            <input 
              type="text" 
              placeholder="Select an option above..." 
              className={styles.chatInput} 
              disabled 
            />
            <button className={styles.sendBtn} disabled>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Floating Speech Bubble */}
      {!isOpen && showBubble && messages.length > 0 && (
        <div className={styles.speechBubble} onClick={toggleChat}>
          <p className={styles.bubbleText}>
            Hi{userName ? ` ${userName.split(" ")[0]}` : ""}! I'm <strong>UnoBot</strong>. How can I help you today? 👋
            {unreadCount > 0 && (
              <span style={{ display: "block", color: "#ef4444", fontSize: "12px", marginTop: "4px", fontWeight: "500" }}>
                You have {unreadCount} new notification{unreadCount > 1 ? "s" : ""}.
              </span>
            )}
          </p>
        </div>
      )}

      {/* Avatar Button */}
      <button className={styles.avatarBtn} onClick={toggleChat} aria-label="Open Chat">
        <Image src="/unobot-v3.png" alt="UnoBot Avatar" width={64} height={64} className={styles.avatarImg} />
        {!isOpen && showBubble && <div className={styles.notificationDot} />}
      </button>
    </div>
  );
}

/** The producer's flat BYJIGBA lettering. Takes the text color; size it with a height class. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="352 474 703 365"
      role="img"
      aria-label="BYJIGBA"
      fill="currentColor"
      className={`block w-auto ${className}`}
    >
      <path fillRule="evenodd" d={B} />
      <path d="M455 476H499L504 650H509.3L515 476H558.5L529 750V837H485.5V752Z" />
      <path d="M617 476H661V785C661 822 645 839 612 839C579 839 563.5 822 563.5 785V679.5L607 674V792Q607 799 612 799Q617 799 617 792Z" />
      <path d="M675.5 476H719.5V837H675.5Z" />
      <path d="M831 609.5V526C831 492 815 474 782.5 474C750 474 734 492 734 526V790C734 823 743 839 760 839C774 839 782 830 784.5 809.5H788.8L796 837H831.5V627.5H782V667.5H787.5V793Q787.5 799.5 782.5 799.5Q777.5 799.5 777.5 793V521Q777.5 513.5 782.5 513.5Q787.5 513.5 787.5 521V615Z" />
      <path fillRule="evenodd" d={B} transform="translate(493.7)" />
      <path
        fillRule="evenodd"
        d="M970 476H1035.5L1054.5 837H1010.5L1009 739H996.5L994 837H950.5ZM1000 561H1005L1008 700H997Z"
      />
    </svg>
  );
}

const B =
  "M352 476H398C432 476 449 492 449 520V596C449 626 442 639 417 646V650.5C442 656 449 668 449 698V792C449 820 440 837 400 837H352ZM396 516H399.5Q406 516 406 522.5V621Q406 628 399 628H396ZM396 668.5H399Q406 668.5 406 675.5V791Q406 797.5 399.5 797.5H396Z";

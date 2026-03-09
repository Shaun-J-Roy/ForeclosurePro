DELIMITER //

DROP PROCEDURE IF EXISTS CalculateTotalPlatformFees //

CREATE PROCEDURE CalculateTotalPlatformFees(OUT total_fees DECIMAL(18,2))
BEGIN
    DECLARE prop_price DECIMAL(18,2);
    DECLARE done INT DEFAULT FALSE;
    DECLARE fee_accumulator DECIMAL(18,2) DEFAULT 0;
    
    -- Declare the Cursor
    DECLARE prop_cursor CURSOR FOR 
        SELECT BasePrice FROM Properties WHERE Status = 'Sold';
        
    -- Declare Continue Handler
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN prop_cursor;

    read_loop: LOOP
        FETCH prop_cursor INTO prop_price;
        
        IF done THEN
            LEAVE read_loop;
        END IF;

        -- Apply a 3% platform fee logic
        SET fee_accumulator = fee_accumulator + (prop_price * 0.03);
    END LOOP;

    CLOSE prop_cursor;

    SET total_fees = fee_accumulator;
END //

DELIMITER ;
